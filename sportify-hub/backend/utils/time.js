// Venues are in India, while servers usually run in UTC.
const istToday = () => new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);

const isIsoDate = (value) => /^\d{4}-\d{2}-\d{2}$/.test(String(value)) && !Number.isNaN(Date.parse(value));

const isTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(String(value));

const gameStart = (game) => new Date(`${game.date}T${game.time}:00+05:30`);

const isUpcoming = (game) => gameStart(game) > new Date();

module.exports = { istToday, isIsoDate, isTime, gameStart, isUpcoming };
