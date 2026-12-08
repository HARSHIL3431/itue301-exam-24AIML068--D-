const { EventEmitter } = require('node:events');

const notificationEmitter = new EventEmitter();

notificationEmitter.on('parcelBooked', async ({ trackingId, customerId }) => {
  try {
    console.log(`Notification listener started for ${trackingId}`);
    await new Promise((resolve) => setImmediate(resolve));
    console.log(`Booking notification processed for ${trackingId} (customer ${customerId})`);
  } catch (error) {
    console.error(`Notification processing failed for ${trackingId}: ${error.message}`);
  }
});

function notifyParcelBookedAfterResponse(res, parcel) {
  res.once('finish', () => {
    console.log(`HTTP response completed for ${parcel.trackingId}`);
    setImmediate(() => {
      console.log(`Notification event triggered for ${parcel.trackingId}`);
      notificationEmitter.emit('parcelBooked', {
        trackingId: parcel.trackingId,
        customerId: String(parcel.customer),
      });
    });
  });
}

module.exports = { notificationEmitter, notifyParcelBookedAfterResponse };
