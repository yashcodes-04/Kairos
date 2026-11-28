export function validateSessionForm(form) {
  const errors = {};
  if (String(form.title || '').trim().length < 4) errors.title = 'Use at least 4 characters.';
  if (!form.topic) errors.topic = 'Choose a topic.';
  if (!form.level) errors.level = 'Choose a level.';
  if (String(form.time || '').trim().length < 5) errors.time = 'Add a day and time, for example Saturday · 2:00 PM.';

  const hours = Number(form.durationHours);
  const minutes = Number(form.durationMinutes);
  const totalMinutes = hours * 60 + minutes;
  if (!Number.isInteger(hours) || !Number.isInteger(minutes) || hours < 0 || hours > 12 || minutes < 0 || minutes > 59 || totalMinutes < 1 || totalMinutes > 720) {
    errors.duration = 'Choose up to 12 hours, with minutes from 0 to 59.';
  }

  const seats = Number(form.seats);
  if (!Number.isInteger(seats) || seats < 1 || seats > 20) errors.seats = 'Choose between 1 and 20 seats.';

  const fee = Number(form.fee);
  if (!Number.isInteger(fee) || fee < 9 || fee > 299) errors.fee = 'Choose a fee from ₹9 to ₹299.';

  if (String(form.description || '').trim().length < 20) errors.description = 'Describe what students will learn in at least 20 characters.';
  return errors;
}
