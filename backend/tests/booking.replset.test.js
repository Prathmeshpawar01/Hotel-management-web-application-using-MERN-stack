// Booking tests on a replica set (transactions enabled), like MongoDB Atlas.
import { registerBookingTests } from './bookingSuite.js';

registerBookingTests({ replSet: true });
