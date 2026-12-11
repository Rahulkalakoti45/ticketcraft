/** OpenAPI description served at /api/docs. Kept next to the code it documents. */
const error = { $ref: '#/components/schemas/Error' };
const json = (schema: object) => ({ 'application/json': { schema } });
const res = (description: string, schema?: object) =>
  schema ? { description, content: json(schema) } : { description };
const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'string' } };
const errors = {
  400: res('Invalid input', error),
  401: res('Missing or invalid token', error),
  404: res('Not found', error),
};
const adminErrors = { ...errors, 403: res('Admins only', error) };

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'TicketCraft API',
    version: '1.0.0',
    description: 'Event ticket booking API. Every error has the shape { error: { code, message, details? } }.',
  },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: { bearer: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: { code: { type: 'string' }, message: { type: 'string' }, details: {} },
          },
        },
      },
      User: {
        type: 'object',
        properties: {
          id: { type: 'string' }, name: { type: 'string' }, email: { type: 'string' },
          role: { type: 'string', enum: ['USER', 'ADMIN'] },
        },
      },
      AuthResult: {
        type: 'object',
        properties: { user: { $ref: '#/components/schemas/User' }, token: { type: 'string' } },
      },
      EventInput: {
        type: 'object',
        required: ['code', 'name', 'venue', 'category', 'startsAt', 'ticketPrice', 'seatsAvailable'],
        properties: {
          code: { type: 'string', example: 'ROCK-2027' },
          name: { type: 'string', example: 'Rock Night' },
          venue: { type: 'string', example: 'City Arena' },
          category: { type: 'string', enum: ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'] },
          startsAt: { type: 'string', format: 'date-time' },
          ticketPrice: { type: 'number', example: 49.99 },
          seatsAvailable: { type: 'integer', example: 100 },
        },
      },
      Event: {
        allOf: [{ $ref: '#/components/schemas/EventInput' }, { type: 'object', properties: { id: { type: 'string' } } }],
      },
      Booking: {
        type: 'object',
        properties: {
          id: { type: 'string' }, eventId: { type: 'string' }, tickets: { type: 'integer' },
          totalPrice: { type: 'number' }, status: { type: 'string', enum: ['CONFIRMED', 'CANCELLED'] },
          bookedAt: { type: 'string', format: 'date-time' },
          cancelledAt: { type: 'string', format: 'date-time', nullable: true },
          canCancel: { type: 'boolean' }, event: { $ref: '#/components/schemas/Event' },
        },
      },
    },
  },
  security: [{ bearer: [] }],
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['Auth'], summary: 'Register a new user', security: [],
        requestBody: { content: json({ type: 'object', properties: { name: { type: 'string' }, email: { type: 'string' }, password: { type: 'string', minLength: 8 } } }) },
        responses: { 201: res('Registered', { $ref: '#/components/schemas/AuthResult' }), 400: errors[400], 409: res('Email taken', error) },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Log in', security: [],
        requestBody: { content: json({ type: 'object', properties: { email: { type: 'string' }, password: { type: 'string' } } }) },
        responses: { 200: res('Logged in', { $ref: '#/components/schemas/AuthResult' }), 401: errors[401] },
      },
    },
    '/api/events': {
      get: { tags: ['Events'], summary: 'List upcoming events', responses: { 200: res('Events', { type: 'array', items: { $ref: '#/components/schemas/Event' } }), 401: errors[401] } },
      post: {
        tags: ['Events'], summary: 'Create an event (admin)',
        requestBody: { content: json({ $ref: '#/components/schemas/EventInput' }) },
        responses: { 201: res('Created', { $ref: '#/components/schemas/Event' }), ...adminErrors, 409: res('Code taken', error) },
      },
    },
    '/api/events/search': {
      get: {
        tags: ['Events'], summary: 'Search upcoming events',
        parameters: ['q', 'name', 'venue', 'category', 'from', 'to', 'minPrice', 'maxPrice'].map((name) => ({ name, in: 'query', schema: { type: 'string' } })),
        responses: { 200: res('Matching events', { type: 'array', items: { $ref: '#/components/schemas/Event' } }), 400: errors[400], 401: errors[401] },
      },
    },
    '/api/events/{id}': {
      get: { tags: ['Events'], summary: 'Get one event', parameters: [idParam], responses: { 200: res('Event', { $ref: '#/components/schemas/Event' }), ...errors } },
      put: {
        tags: ['Events'], summary: 'Update an event (admin, partial)', parameters: [idParam],
        requestBody: { content: json({ $ref: '#/components/schemas/EventInput' }) },
        responses: { 200: res('Updated', { $ref: '#/components/schemas/Event' }), ...adminErrors, 409: res('Code taken', error) },
      },
      delete: { tags: ['Events'], summary: 'Delete an event (admin)', parameters: [idParam], responses: { 204: res('Deleted'), ...adminErrors, 409: res('Has confirmed bookings', error) } },
    },
    '/api/events/{id}/add-seats': {
      post: {
        tags: ['Events'], summary: 'Add seats (admin)', parameters: [idParam],
        requestBody: { content: json({ type: 'object', properties: { seats: { type: 'integer', example: 50 } } }) },
        responses: { 200: res('Updated event', { $ref: '#/components/schemas/Event' }), ...adminErrors },
      },
    },
    '/api/events/{id}/book': {
      post: {
        tags: ['Bookings'], summary: 'Book tickets', parameters: [idParam],
        requestBody: { content: json({ type: 'object', properties: { tickets: { type: 'integer', example: 2 } } }) },
        responses: { 201: res('Booked', { $ref: '#/components/schemas/Booking' }), ...errors, 409: res('Not enough seats or event started', error) },
      },
    },
    '/api/bookings/me': {
      get: { tags: ['Bookings'], summary: "The logged-in user's bookings", responses: { 200: res('Bookings', { type: 'array', items: { $ref: '#/components/schemas/Booking' } }), 401: errors[401] } },
    },
    '/api/bookings/{id}/cancel': {
      post: { tags: ['Bookings'], summary: 'Cancel own booking', parameters: [idParam], responses: { 200: res('Cancelled', { $ref: '#/components/schemas/Booking' }), ...errors, 403: res('Not your booking', error), 409: res('Already cancelled or event started', error) } },
    },
    '/api/admin/stats': {
      get: { tags: ['Admin'], summary: 'Sales stats (admin)', responses: { 200: res('Stats'), ...adminErrors } },
    },
  },
};
