const { campaignState, settingsStore } = require("../state");
const { getOrCreateProduct, createOrder, createShipment } = require("../services/bigcommerce");

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitWhilePaused() {
    return new Promise((resolve) => {
        const check = () => {
            if (campaignState.stopped) return resolve();
            if (!campaignState.paused) return resolve();
            setTimeout(check, 500);
        };
        check();
    });
}

async function runCampaign() {
    const recipients = campaignState.recipients;
    const key = settingsStore.active;

    if (!key) {
        campaignState.state = "stopped";
        campaignState.feed.push({ type: "error", message: "No API key configured", time: new Date().toISOString() });
        return;
    }

    for (let i = 0; i < recipients.length; i++) {
        if (campaignState.stopped) break;

        await waitWhilePaused();
        if (campaignState.stopped) break;

        const customer = recipients[i];
        if (customer._status === "Sent") continue;

        try {
            campaignState.feed.push({
                type: "info",
                message: `Processing: ${customer.email}`,
                time: new Date().toISOString(),
            });

            // Build public URL for product image if one was uploaded
            let imagePublicUrl = null;
            if (campaignState.productImage) {
                const domain = process.env.REPLIT_DEV_DOMAIN;
                if (domain) imagePublicUrl = `https://${domain}${campaignState.productImage}`;
            }

            const productId = await getOrCreateProduct(customer, key, imagePublicUrl);
            const order = await createOrder(productId, customer, key);
            const shipment = await createShipment(order.id, key);

            customer._status = "Sent";
            customer._orderId = order.id;
            customer._productId = productId;

            campaignState.delivered++;
            campaignState.remaining = Math.max(0, campaignState.remaining - 1);

            campaignState.feed.push({
                type: "success",
                message: `✓ Order #${order.id} created for ${customer.email} | Tracking: ${shipment.tracking_number}`,
                time: new Date().toISOString(),
            });
        } catch (err) {
            const status = err.response?.status;

            // Immediately stop campaign if API credentials are invalid/expired
            if (status === 401 || status === 403) {
                customer._status = "Failed";
                campaignState.failed++;
                campaignState.remaining = Math.max(0, campaignState.remaining - 1);
                campaignState.state = "stopped";
                campaignState.stopped = true;
                campaignState.feed.push({
                    type: "error",
                    message: `🔑 API credentials rejected (${status}) — campaign stopped immediately. Re-check your API key in Settings.`,
                    time: new Date().toISOString(),
                });
                return; // exit runCampaign entirely
            }

            customer._status = "Failed";
            campaignState.failed++;
            campaignState.remaining = Math.max(0, campaignState.remaining - 1);

            campaignState.feed.push({
                type: "error",
                message: `✗ Failed for ${customer.email}: ${err.response?.data?.title || err.message}`,
                time: new Date().toISOString(),
            });
        }

        if (i < recipients.length - 1 && !campaignState.stopped) {
            let delayMs = campaignState.delay * 1000;
            if (campaignState.randomDelay) {
                delayMs += (Math.random() * 2000 - 1000);
                delayMs = Math.max(0, delayMs);
            }
            if (delayMs > 0) await sleep(delayMs);
        }
    }

    if (!campaignState.stopped) {
        campaignState.state = "done";
        campaignState.remaining = 0;
        campaignState.feed.push({
            type: "info",
            message: `Campaign complete — ${campaignState.delivered} delivered, ${campaignState.failed} failed`,
            time: new Date().toISOString(),
        });
    }
}

module.exports = { runCampaign };
