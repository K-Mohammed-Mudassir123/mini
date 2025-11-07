const moment = require('moment');

/**
 * Generate available time slots for a doctor on a specific date
 * @param {Object} doctor - Doctor document with availability and exceptions
 * @param {String} dateStr - Date in YYYY-MM-DD format
 * @param {Array} existingAppointments - Array of confirmed/pending appointments
 * @returns {Array} Array of slot objects
 */
function generateSlots(doctor, dateStr, existingAppointments = []) {
  const date = moment(dateStr, 'YYYY-MM-DD');
  const dayOfWeek = date.day(); // 0=Sunday, 6=Saturday
  
  // Find weekly availability for this day
  const weeklyAvail = doctor.availability?.find(a => a.dayOfWeek === dayOfWeek);
  
  // Find exceptions for this specific date
  const exception = doctor.exceptions?.find(e => e.date === dateStr);
  
  let slots = [];
  
  // Handle blocked exception - return empty slots
  if (exception && exception.type === 'blocked') {
    return generateBlockedSlots(dateStr, exception);
  }
  
  // Generate slots from weekly availability
  if (weeklyAvail) {
    slots = slots.concat(
      generateSlotsFromTimeRange(
        dateStr,
        weeklyAvail.startTime,
        weeklyAvail.endTime,
        weeklyAvail.slotDurationMins || 30
      )
    );
  }
  
  // Add extra slots from exception
  if (exception && exception.type === 'extra') {
    slots = slots.concat(
      generateSlotsFromTimeRange(
        dateStr,
        exception.startTime,
        exception.endTime,
        weeklyAvail?.slotDurationMins || 30
      )
    );
  }
  
  // Sort slots by start time
  slots.sort((a, b) => new Date(a.start) - new Date(b.start));
  
  // Remove duplicates (in case of overlapping weekly + extra)
  slots = removeDuplicateSlots(slots);
  
  // Mark slots as booked/free based on existing appointments
  slots = markSlotsAvailability(slots, existingAppointments);
  
  return slots;
}

/**
 * Generate time slots from a time range
 */
function generateSlotsFromTimeRange(dateStr, startTime, endTime, durationMins) {
  const slots = [];
  const date = moment(dateStr, 'YYYY-MM-DD');
  
  let current = moment(`${dateStr} ${startTime}`, 'YYYY-MM-DD HH:mm');
  const end = moment(`${dateStr} ${endTime}`, 'YYYY-MM-DD HH:mm');
  
  while (current.isBefore(end)) {
    const slotEnd = moment(current).add(durationMins, 'minutes');
    
    if (slotEnd.isAfter(end)) {
      break; // Don't create partial slots beyond end time
    }
    
    slots.push({
      start: current.toISOString(),
      end: slotEnd.toISOString(),
      status: 'free',
      available: true
    });
    
    current = slotEnd;
  }
  
  return slots;
}

/**
 * Generate blocked slots for display
 */
function generateBlockedSlots(dateStr, exception) {
  const slots = [];
  const current = moment(`${dateStr} ${exception.startTime}`, 'YYYY-MM-DD HH:mm');
  const end = moment(`${dateStr} ${exception.endTime}`, 'YYYY-MM-DD HH:mm');
  
  slots.push({
    start: current.toISOString(),
    end: end.toISOString(),
    status: 'blocked',
    available: false
  });
  
  return slots;
}

/**
 * Remove duplicate slots (same start time)
 */
function removeDuplicateSlots(slots) {
  const seen = new Set();
  return slots.filter(slot => {
    if (seen.has(slot.start)) {
      return false;
    }
    seen.add(slot.start);
    return true;
  });
}

/**
 * Mark slots as booked or free based on existing appointments
 */
function markSlotsAvailability(slots, existingAppointments) {
  return slots.map(slot => {
    const slotStart = new Date(slot.start);
    const slotEnd = new Date(slot.end);
    
    // Check if any appointment overlaps with this slot
    const isBooked = existingAppointments.some(apt => {
      const aptStart = new Date(apt.slotStart);
      const aptEnd = new Date(apt.slotEnd);
      
      // Check for overlap
      return (
        (slotStart >= aptStart && slotStart < aptEnd) ||
        (slotEnd > aptStart && slotEnd <= aptEnd) ||
        (slotStart <= aptStart && slotEnd >= aptEnd)
      );
    });
    
    return {
      ...slot,
      status: isBooked ? 'booked' : slot.status,
      available: !isBooked && slot.status !== 'blocked'
    };
  });
}

/**
 * Check if a slot overlaps with existing appointments
 */
function hasOverlap(slotStart, slotEnd, appointments) {
  const start = new Date(slotStart);
  const end = new Date(slotEnd);
  
  return appointments.some(apt => {
    const aptStart = new Date(apt.slotStart);
    const aptEnd = new Date(apt.slotEnd);
    
    return (
      (start >= aptStart && start < aptEnd) ||
      (end > aptStart && end <= aptEnd) ||
      (start <= aptStart && end >= aptEnd)
    );
  });
}

/**
 * Check if slot is within doctor's available times
 */
function isSlotWithinAvailability(slotStart, slotEnd, doctor) {
  const start = moment(slotStart);
  const end = moment(slotEnd);
  const dateStr = start.format('YYYY-MM-DD');
  const dayOfWeek = start.day();
  
  // Check for blocked exception
  const exception = doctor.exceptions?.find(e => e.date === dateStr);
  if (exception && exception.type === 'blocked') {
    const blockStart = moment(`${dateStr} ${exception.startTime}`, 'YYYY-MM-DD HH:mm');
    const blockEnd = moment(`${dateStr} ${exception.endTime}`, 'YYYY-MM-DD HH:mm');
    
    // If slot overlaps with blocked time, reject
    if (start.isBetween(blockStart, blockEnd, null, '[)') || 
        end.isBetween(blockStart, blockEnd, null, '(]')) {
      return false;
    }
  }
  
  // Check weekly availability
  const weeklyAvail = doctor.availability?.find(a => a.dayOfWeek === dayOfWeek);
  if (!weeklyAvail) {
    // Check if there's an extra exception for this date
    if (exception && exception.type === 'extra') {
      const extraStart = moment(`${dateStr} ${exception.startTime}`, 'YYYY-MM-DD HH:mm');
      const extraEnd = moment(`${dateStr} ${exception.endTime}`, 'YYYY-MM-DD HH:mm');
      return start.isSameOrAfter(extraStart) && end.isSameOrBefore(extraEnd);
    }
    return false;
  }
  
  const availStart = moment(`${dateStr} ${weeklyAvail.startTime}`, 'YYYY-MM-DD HH:mm');
  const availEnd = moment(`${dateStr} ${weeklyAvail.endTime}`, 'YYYY-MM-DD HH:mm');
  
  return start.isSameOrAfter(availStart) && end.isSameOrBefore(availEnd);
}

/**
 * Count appointments for a doctor on a specific date
 */
function countAppointmentsOnDate(appointments, dateStr) {
  const date = moment(dateStr, 'YYYY-MM-DD');
  
  return appointments.filter(apt => {
    const aptDate = moment(apt.slotStart);
    return aptDate.isSame(date, 'day');
  }).length;
}

module.exports = {
  generateSlots,
  hasOverlap,
  isSlotWithinAvailability,
  countAppointmentsOnDate
};
