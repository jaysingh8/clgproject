export const hasOverlappingEventBooking = (bookings, requestedStart, durationHours) => {
    const requestedEnd = new Date(requestedStart.getTime() + durationHours * 60 * 60 * 1000);

    return bookings.some((booking) => {
        const existingStart = new Date(booking.eventDate);
        if (booking.eventTime) {
            const [hours, minutes] = booking.eventTime.split(":").map(Number);
            existingStart.setHours(hours, minutes, 0, 0);
        }
        const existingEnd = new Date(existingStart.getTime() + (booking.durationHours || 1) * 60 * 60 * 1000);
        return existingStart < requestedEnd && existingEnd > requestedStart;
    });
};
