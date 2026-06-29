const userStates    = new Map();
const userSettings  = new Map();

function makeState() {
    return {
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
        productImage: null,
    };
}

function makeSettings() {
    return { keys: [], active: null };
}

function getUserState(uid) {
    if (!userStates.has(uid)) userStates.set(uid, makeState());
    return userStates.get(uid);
}

function getUserSettings(uid) {
    if (!userSettings.has(uid)) userSettings.set(uid, makeSettings());
    return userSettings.get(uid);
}

module.exports = { getUserState, getUserSettings };
