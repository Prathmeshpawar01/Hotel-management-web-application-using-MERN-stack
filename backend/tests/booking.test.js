// Booking tests on a standalone MongoDB (no transactions), like a default local install.
import { registerBookingTests } from './bookingSuite.js';

registerBookingTests({ replSet: false });
