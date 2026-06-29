const axios = require("axios");

function getApi(key) {
    return axios.create({
        baseURL: `https://api.bigcommerce.com/stores/${key.storeHash}`,
        headers: {
            "X-Auth-Token": key.accessToken,
            "X-Auth-Client": key.clientId || "",
            "Accept": "application/json",
            "Content-Type": "application/json",
        },
    });
}

async function getProductBySku(sku, key) {
    const api = getApi(key);
    const res = await api.get("/v3/catalog/products", { params: { sku } });
    if (!res.data.data.length) return null;
    return res.data.data[0];
}

async function setProductImage(productId, imageUrl, key) {
    try {
        const api = getApi(key);
        await api.post(`/v3/catalog/products/${productId}/images`, {
            image_url: imageUrl,
            is_thumbnail: true,
            sort_order: 0,
        });
        console.log(`Product image set for product ${productId}`);
    } catch (err) {
        console.warn("Could not set product image:", err.response?.data || err.message);
    }
}

async function getOrCreateProduct(product, key, imagePublicUrl) {
    const existing = await getProductBySku(product.sku, key);
    if (existing) {
        console.log("Using Existing Product:", existing.id);
        if (imagePublicUrl) await setProductImage(existing.id, imagePublicUrl, key);
        return existing.id;
    }
    console.log("Creating Product...");
    const api = getApi(key);
    const body = {
        name: product.product_name,
        type: "physical",
        price: Number(product.price),
        weight: 1,
        sku: product.sku,
        inventory_tracking: "none",
    };
    const res = await api.post("/v3/catalog/products", body);
    const productId = res.data.data.id;
    if (imagePublicUrl) await setProductImage(productId, imagePublicUrl, key);
    return productId;
}

async function createOrder(productId, customer, key) {
    const api = getApi(key);
    const replaceTags = (value) => {
        if (value === undefined || value === null) return "";
        return String(value)
            .replaceAll("{email}", customer.email || "")
            .replaceAll("{firstname}", customer.first_name || "")
            .replaceAll("{lastname}", customer.last_name || "")
            .replaceAll("{fullname}", `${customer.first_name || ""} ${customer.last_name || ""}`.trim())
            .replaceAll("{phone}", customer.phone || "")
            .replaceAll("{product}", customer.product_name || "")
            .replaceAll("{sku}", customer.sku || "")
            .replaceAll("{price}", customer.price || "")
            .replaceAll("{quantity}", customer.quantity || "");
    };
    const row = {};
    for (const k in customer) { row[k] = replaceTags(customer[k]); }

    const usAddresses = [
        { street_1: "123 Main St", city: "Dallas", state: "Texas", zip: "75001" },
        { street_1: "456 Oak Ave", city: "Houston", state: "Texas", zip: "77001" },
        { street_1: "789 Pine Rd", city: "Miami", state: "Florida", zip: "33101" },
        { street_1: "101 Sunset Blvd", city: "Los Angeles", state: "California", zip: "90001" },
        { street_1: "555 Broadway", city: "New York", state: "New York", zip: "10001" },
        { street_1: "202 Lake Shore Dr", city: "Chicago", state: "Illinois", zip: "60601" },
        { street_1: "909 Camelback Rd", city: "Phoenix", state: "Arizona", zip: "85001" },
        { street_1: "88 Ocean Ave", city: "San Diego", state: "California", zip: "92101" },
        { street_1: "777 Liberty St", city: "Las Vegas", state: "Nevada", zip: "89101" },
        { street_1: "505 Market St", city: "San Francisco", state: "California", zip: "94103" },
    ];

    const randomAddress = usAddresses[Math.floor(Math.random() * usAddresses.length)];
    const address = {
        first_name: row.first_name, last_name: row.last_name,
        street_1: randomAddress.street_1, city: randomAddress.city,
        state: randomAddress.state, zip: randomAddress.zip,
        country: "United States", email: row.email, phone: row.phone,
    };

    const body = {
        billing_address: address,
        shipping_addresses: [{ ...address }],
        products: [{ product_id: productId, quantity: Number(row.quantity) || 1 }],
        status_id: 1,
    };
    const res = await api.post("/v2/orders", body);
    return res.data;
}

async function getOrderProducts(orderId, key) {
    const api = getApi(key);
    const res = await api.get(`/v2/orders/${orderId}/products`);
    return res.data;
}

async function createShipment(orderId, key) {
    const products = await getOrderProducts(orderId, key);
    if (!products.length) throw new Error("No products found in order.");
    const items = products.map((item) => ({ order_product_id: item.id, quantity: item.quantity }));
    const trackingNumber = "TRK" + Date.now() + Math.floor(Math.random() * 100000);
    const shipmentBody = {
        order_address_id: products[0].order_address_id,
        tracking_number: trackingNumber,
        shipping_provider: "usps",
        comments: "Automatically Fulfilled",
        items,
    };
    const api = getApi(key);
    const res = await api.post(`/v2/orders/${orderId}/shipments`, shipmentBody);
    return res.data;
}

module.exports = { getOrCreateProduct, createOrder, getOrderProducts, createShipment };