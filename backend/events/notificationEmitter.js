const { EventEmitter } = require('node:events');

const notificationEmitter = new EventEmitter();

async function handleBookingNotification({ trackingId, customerId }, processNotification = () =>
  new Promise((resolve) => setImmediate(resolve))) {
  try {
    console.log(`Notification listener started for ${trackingId}`);
    await processNotification();
    console.log(`Booking notification processed for ${trackingId} (customer ${customerId})`);
  } catch (error) {
    console.error(`Notification processing failed for ${trackingId}: ${error.message}`);
  }
}

notificationEmitter.on('parcelBooked', (event) => {
  void handleBookingNotification(event);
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

module.exports = { notificationEmitter, notifyParcelBookedAfterResponse, handleBookingNotification };
