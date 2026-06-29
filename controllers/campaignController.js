const { getOrCreateProduct, createOrder, createShipment } = require("../services/bigcommerce");

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitWhilePaused(state) {
    return new Promise((resolve) => {
        const check = () => {
            if (state.stopped) return resolve();
            if (!state.paused)  return resolve();
            setTimeout(check, 500);
        };
        check();
    });
}

async function runCampaign(state, store) {
    const recipients = state.recipients;
    const key        = store.active;

    if (!key) {
        state.state = "stopped";
        state.feed.push({ type: "error", message: "No API key configured", time: new Date().toISOString() });
        return;
    }

    for (let i = 0; i < recipients.length; i++) {
        if (state.stopped) break;

        await waitWhilePaused(state);
        if (state.stopped) break;

        const customer = recipients[i];
        if (customer._status === "Sent") continue;

        try {
            state.feed.push({ type: "info", message: `Processing: ${customer.email}`, time: new Date().toISOString() });

            let imagePublicUrl = null;
            if (state.productImage) {
                const domain = process.env.REPLIT_DEV_DOMAIN;
                if (domain) imagePublicUrl = `https://${domain}${state.productImage}`;
            }

            const productId = await getOrCreateProduct(customer, key, imagePublicUrl);
            const order     = await createOrder(productId, customer, key);
            const shipment  = await createShipment(order.id, key);

            customer._status    = "Sent";
            customer._orderId   = order.id;
            customer._productId = productId;

            state.delivered++;
            state.remaining = Math.max(0, state.remaining - 1);
            state.feed.push({
                type: "success",
                message: `✓ Order #${order.id} created for ${customer.email} | Tracking: ${shipment.tracking_number}`,
                time: new Date().toISOString(),
            });
        } catch (err) {
            const status = err.response?.status;

            if (status === 401 || status === 403) {
                customer._status = "Failed";
                state.failed++;
                state.remaining = Math.max(0, state.remaining - 1);
                state.state   = "stopped";
                state.stopped = true;
                state.feed.push({
                    type: "error",
                    message: `🔑 API credentials rejected (${status}) — campaign stopped. Re-check your API key in Settings.`,
                    time: new Date().toISOString(),
                });
                return;
            }

            customer._status = "Failed";
            state.failed++;
            state.remaining = Math.max(0, state.remaining - 1);
            state.feed.push({
                type: "error",
                message: `✗ Failed for ${customer.email}: ${err.response?.data?.title || err.message}`,
                time: new Date().toISOString(),
            });
        }

        if (i < recipients.length - 1 && !state.stopped) {
            let delayMs = state.delay * 1000;
            if (state.randomDelay) {
                delayMs += (Math.random() * 2000 - 1000);
                delayMs = Math.max(0, delayMs);
            }
            if (delayMs > 0) await sleep(delayMs);
        }
    }

    if (!state.stopped) {
        state.state     = "done";
        state.remaining = 0;
        state.feed.push({
            type: "info",
            message: `Campaign complete — ${state.delivered} delivered, ${state.failed} failed`,
            time: new Date().toISOString(),
        });
    }
}

module.exports = { runCampaign };
