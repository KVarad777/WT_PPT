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
      tx.insertPayment(appointment.id, 800, 'captured');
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
      const q = req.query?.q ?? '';
      const doctors = db.searchDoctors(q);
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
      const doctorId = Number(req.query?.doctorId ?? 101);
      if (!Number.isInteger(doctorId) || doctorId <= 0) {
        throw new HttpError(400, 'INVALID_DOCTOR_ID', 'doctorId must be a positive integer');
      }
      const slots = db.getSlotsByDoctor(doctorId);
      return {
        status: 200,
        body: { doctorId, slots },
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
