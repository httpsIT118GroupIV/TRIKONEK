import { supabase } from './supabaseClient';

async function rpc(fn, args = {}) {
  const { data, error } = await supabase.rpc(fn, args);
  if (error) throw error;
  return data;
}

export const REPORT_KINDS = ['overcharge', 'plate_mismatch', 'unsafe', 'other'];

export const rateRental = (rentalId, driverId, stars, comment) =>
  rpc('rate_rental', { p_rental: rentalId, p_driver: driverId, p_stars: stars, p_comment: comment });
export const rateSticker = (tripId, stars, comment) =>
  rpc('rate_sticker_trip', { p_trip: String(tripId), p_stars: stars, p_comment: comment });
export const plateRating = (plate) => rpc('plate_rating', { p_plate: plate });
export const myRating = () => rpc('my_rating');

export const fileReport = (plate, kind, details, contact) =>
  rpc('file_report', { p_plate: plate, p_kind: kind, p_details: details, p_contact: contact || null });
export const adminReports = () => rpc('admin_reports');
export const adminSetReport = (id, status, note) =>
  rpc('admin_set_report', { p_id: id, p_status: status, p_note: note });
export const adminFlags = () => rpc('admin_flags');

const CODES = ['rate_denied', 'already_rated', 'too_many', 'bad_report'];
export function ratingErrorKey(message = '') {
  const c = CODES.find((x) => message.includes(x));
  return c ? `rep.err.${c}` : null;
}