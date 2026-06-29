const campaignState = {
    state: "idle",
    uploaded: 0,
    delivered: 0,
    failed: 0,
    remaining: 0,
    csvFile: null,
    recipients: [],
    feed: [],
    paused: false,
    stopped: false,
    delay: 0,
    randomDelay: false,
};

const settingsStore = {
    keys: [],
    active: null,
};

module.exports = { campaignState, settingsStore };
