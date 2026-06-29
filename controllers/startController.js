const path = require("path");

const readCSV = require("../utils/csvReader");

const {
    getOrCreateProduct,
    createOrder,
    createShipment
} = require("../services/bigcommerce");


async function start(req, res) {

    try {

        const filePath = path.join(__dirname, "..", "customers.csv");

        const customers = await readCSV(filePath);

        let success = 0;
        let failed = 0;

        for (const customer of customers) {

            try {

                console.log("----------------------------------------");
                console.log("Customer :", customer.email);

                // Existing product use karega, warna create karega
                const productId = await getOrCreateProduct(customer);

                console.log("Product ID :", productId);

                const order = await createOrder(productId, customer);

console.log("Order Created :", order.id);

const shipment = await createShipment(order.id);

console.log("Shipment Created :", shipment.id);

success++;

            } catch (err) {

                failed++;

                console.log("Failed :", err.response?.data || err.message);

            }

        }

        res.json({
            success,
            failed
        });

    } catch (err) {

        console.log(err);

        res.status(500).json({
            error: err.message
        });

    }

}

module.exports = {
    start
};