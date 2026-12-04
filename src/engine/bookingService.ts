import { InMemoryDatabase } from './database';
import {
  HttpError,
  MockExpressRouter,
  jsonParser,
  namedMiddleware,
  requireLogin,
  validateSlotBody,
  type MockRequest,
  type MockResponse,
} from './router';

export interface BookingOptions {
  requirePayment?: boolean;
  amountInr?: number;
  simulatePaymentFailure?: boolean;
  simulateServerError?: boolean;
}

export interface BookingServiceResult {
  appointmentId: number;
  patientId: number;
  slotId: number;
  status: 'confirmed';
  paymentStatus?: 'captured';
  committed: boolean;
}

export function bookSlotTransactional(
  db: InMemoryDatabase,
  patientId: number,
  slotId: number,
  options: BookingOptions = {},
): BookingServiceResult {
  if (options.simulateServerError) {
    throw new Error('ECONNRESET: primary DB pool connection dropped');
  }

  const tx = db.beginTransaction();
  try {
    const claim = tx.claimFreeSlot(slotId);
    if (claim.rowCount === 0) {
      tx.rollback();
      throw new HttpError(409, 'SLOT_ALREADY_TAKEN', `Slot #${slotId} is no longer free`);
    }

    const appointment = tx.insertAppointment(patientId, slotId);

    if (options.requirePayment) {
      if (options.simulatePaymentFailure) {
        tx.rollback();
        throw new HttpError(
          402,
          'PAYMENT_FAILED',
          'Payment capture declined; slot claim rolled back',
        );
      }
      tx.insertPayment(appointment.id, options.amountInr ?? 800, 'captured');
    }

    tx.commit();
    return {
      appointmentId: appointment.id,
      patientId,
      slotId,
      status: 'confirmed',
      paymentStatus: options.requirePayment ? 'captured' : undefined,
      committed: tx.isCommitted(),
    };
  } catch (err) {
    if (!tx.isCommitted() && !tx.isRolledBack()) {
      tx.rollback();
    }
    throw err;
  }
}

export function createPractoMockApp(
  db: InMemoryDatabase,
  getBookingOptions: () => BookingOptions = () => ({}),
): MockExpressRouter {
  const router = new MockExpressRouter();

  router.register(
    'GET',
    '/api/doctors',
    jsonParser,
    namedMiddleware('doctorSearchHandler', (req) => {
      if (getBookingOptions().simulateServerError) {
        throw new Error('ECONNRESET: search database pool unavailable');
      }
      const q = req.query?.q ?? '';
      const city = req.query?.city;
      const mode = (req.query?.mode as 'all' | 'in-clinic' | 'video' | undefined) ?? 'all';
      const doctors = db.searchDoctors(q, { city, mode });
      return {
        status: 200,
        body: { query: q, count: doctors.length, doctors },
        middlewareTrace: [],
      };
    }),
  );

  router.register(
    'GET',
    '/api/slots',
    jsonParser,
    namedMiddleware('slotListHandler', (req) => {
      if (getBookingOptions().simulateServerError) {
        throw new Error('ECONNRESET: slot database pool unavailable');
      }
      const doctorId = Number(req.query?.doctorId ?? 101);
      if (!Number.isInteger(doctorId) || doctorId <= 0) {
        throw new HttpError(400, 'INVALID_DOCTOR_ID', 'doctorId must be a positive integer');
      }
      const date = req.query?.date;
      const slots = db.getSlotsByDoctor(doctorId, date);
      return {
        status: 200,
        body: { doctorId, date, slots },
        middlewareTrace: [],
      };
    }),
  );

  router.register(
    'POST',
    '/api/appointments',
    jsonParser,
    requireLogin,
    validateSlotBody,
    namedMiddleware('appointmentBookingHandler', (req) => {
      const patientId = req.session!.userId;
      const slotId = req.body!.slotId as number;
      const result = bookSlotTransactional(db, patientId, slotId, getBookingOptions());
      return {
        status: 201,
        body: result,
        middlewareTrace: [],
      };
    }),
  );

  return router;
}

export function dispatchMockRequest(router: MockExpressRouter, req: MockRequest): MockResponse {
  return router.dispatch(req);
}
