import type { OpenAPIV3 } from 'openapi-types';

export const swaggerSpec: OpenAPIV3.Document = {
  openapi: '3.0.3',
  info: {
    title: 'KST UB Core System API',
    version: '1.0.0',
    description: 'API Backend Core System & Executive Dashboard KST UB.',
  },
  servers: [
    {
      url: 'http://localhost:3000',
      description: 'Local development',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      refreshCookie: {
        type: 'apiKey',
        in: 'cookie',
        name: 'refresh_token',
      },
    },
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: {
          timestamp: { type: 'string', format: 'date-time' },
          response: { nullable: true },
          error: {
            type: 'object',
            properties: {
              code: { type: 'integer' },
              message: { type: 'string' },
            },
          },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['username', 'password'],
        properties: {
          username: { type: 'string', example: 'admin' },
          password: { type: 'string', example: 'admin123' },
        },
      },
      UserCreateRequest: {
        type: 'object',
        required: ['username', 'password', 'name'],
        properties: {
          username: { type: 'string', example: 'budi' },
          email: { type: 'string', nullable: true, example: 'budi@example.com' },
          password: { type: 'string', example: 'budi123' },
          name: { type: 'string', example: 'Budi' },
          globalRole: { type: 'string', enum: ['SUPER_ADMIN', 'MANAGEMENT', 'NONE'] },
          roles: {
            type: 'object',
            example: { kst1: ['VIEWER'], kst2: ['ADMIN'] },
          },
        },
      },
      KstRequest: {
        type: 'object',
        required: ['id', 'name', 'backendUrl'],
        properties: {
          id: { type: 'string', example: 'kst4' },
          name: { type: 'string', example: 'KST Kepanjen' },
          description: { type: 'string', nullable: true },
          backendUrl: { type: 'string', example: 'http://localhost:8084' },
          websiteUrl: { type: 'string', nullable: true },
          iconUri: { type: 'string', nullable: true },
          status: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
        },
      },
      MasterProjectRequest: {
        type: 'object',
        required: ['kstId', 'title'],
        properties: {
          kstId: { type: 'string', example: 'kst2' },
          title: { type: 'string', example: 'Riset Energi Terbarukan' },
          status: { type: 'string', enum: ['ACTIVE', 'COMPLETED', 'DRAFT', 'CANCELLED'] },
          year: { type: 'integer', nullable: true, example: 2026 },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/login': {
      post: {
        tags: ['Auth'],
        security: [],
        summary: 'Login user',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } } },
        },
        responses: {
          '200': { description: 'Login berhasil dan refresh token dikirim sebagai HTTP-only cookie' },
          '401': { description: 'Username atau password salah', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'Logout dan revoke refresh token',
        responses: { '200': { description: 'Logout berhasil' }, '401': { description: 'Unauthorized' } },
      },
    },
    '/auth/refresh': {
      post: {
        tags: ['Auth'],
        security: [{ refreshCookie: [] }],
        summary: 'Generate access token baru dari refresh token cookie',
        responses: { '200': { description: 'Token baru' }, '401': { description: 'Refresh token tidak valid' } },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Auth'],
        summary: 'Current user beserta roles per KST',
        responses: { '200': { description: 'Current user' }, '401': { description: 'Unauthorized' } },
      },
    },
    '/users': {
      get: { tags: ['Users'], summary: 'List user paginated', responses: { '200': { description: 'List user' } } },
      post: {
        tags: ['Users'],
        summary: 'Create user dan assign role per KST',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/UserCreateRequest' } } } },
        responses: { '201': { description: 'User dibuat' }, '403': { description: 'SUPER_ADMIN only' } },
      },
    },
    '/users/{id}': {
      get: { tags: ['Users'], summary: 'Detail user', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Detail user' } } },
      put: { tags: ['Users'], summary: 'Update user dan replace roles', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'User diperbarui' } } },
      delete: { tags: ['Users'], summary: 'Soft delete user', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'User inactive' } } },
    },
    '/roles': {
      get: { tags: ['Roles'], summary: 'List global role dan KST role', responses: { '200': { description: 'Role list' } } },
    },
    '/ksts': {
      get: { tags: ['KST Registry'], summary: 'List KST registry', responses: { '200': { description: 'List KST' } } },
      post: {
        tags: ['KST Registry'],
        summary: 'Create KST registry',
        requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/KstRequest' } } } },
        responses: { '201': { description: 'KST dibuat' } },
      },
    },
    '/ksts/{id}': {
      get: { tags: ['KST Registry'], summary: 'Detail KST', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', example: 'kst2' } }], responses: { '200': { description: 'Detail KST' } } },
      put: { tags: ['KST Registry'], summary: 'Update KST registry', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'KST diperbarui' } } },
      delete: { tags: ['KST Registry'], summary: 'Soft delete KST', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'KST inactive' } } },
    },
    '/contract': {
      get: { tags: ['Gateway'], summary: 'Ambil contract dari semua KST active', responses: { '200': { description: 'Contract aggregate' } } },
    },
    '/{kstId}/contract': {
      get: { tags: ['Gateway'], summary: 'Proxy contract satu KST', parameters: [{ name: 'kstId', in: 'path', required: true, schema: { type: 'string', pattern: '^kst[0-9]+$' } }], responses: { '200': { description: 'Contract KST' } } },
    },
    '/{kstId}/health': {
      get: { tags: ['Gateway'], summary: 'Proxy health satu KST', parameters: [{ name: 'kstId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Health KST' } } },
    },
    '/{kstId}/data/{path}': {
      get: { tags: ['Gateway'], summary: 'Proxy read data KST', parameters: [{ name: 'kstId', in: 'path', required: true, schema: { type: 'string' } }, { name: 'path', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Response backend KST' } } },
      post: { tags: ['Gateway'], summary: 'Proxy create/write data KST', responses: { '200': { description: 'Response backend KST' }, '403': { description: 'Role tidak boleh write' } } },
      put: { tags: ['Gateway'], summary: 'Proxy update data KST', responses: { '200': { description: 'Response backend KST' }, '403': { description: 'Role tidak boleh write' } } },
      patch: { tags: ['Gateway'], summary: 'Proxy patch data KST', responses: { '200': { description: 'Response backend KST' }, '403': { description: 'Role tidak boleh write' } } },
    },
    '/{kstId}/query': {
      post: { tags: ['Gateway'], summary: 'Proxy read-only query KST', parameters: [{ name: 'kstId', in: 'path', required: true, schema: { type: 'string' } }], responses: { '200': { description: 'Query result' } } },
    },
    '/dashboard/summary': {
      get: { tags: ['Dashboard'], summary: 'Executive KPI summary', responses: { '200': { description: 'Summary' } } },
    },
    '/dashboard/kpi': {
      get: { tags: ['Dashboard'], summary: 'KPI detail', responses: { '200': { description: 'KPI' } } },
    },
    '/dashboard/trends': {
      get: { tags: ['Dashboard'], summary: 'Monthly trends', parameters: [{ name: 'year', in: 'query', schema: { type: 'integer', example: 2026 } }], responses: { '200': { description: 'Trends' } } },
    },
    '/master/projects': {
      get: { tags: ['Master Data'], summary: 'List projects', responses: { '200': { description: 'List projects' } } },
      post: { tags: ['Master Data'], summary: 'Create project', requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/MasterProjectRequest' } } } }, responses: { '201': { description: 'Project dibuat' } } },
    },
    '/master/partners': {
      get: { tags: ['Master Data'], summary: 'List partners', responses: { '200': { description: 'List partners' } } },
      post: { tags: ['Master Data'], summary: 'Create partner', responses: { '201': { description: 'Partner dibuat' } } },
    },
    '/master/products': {
      get: { tags: ['Master Data'], summary: 'List products', responses: { '200': { description: 'List products' } } },
      post: { tags: ['Master Data'], summary: 'Create product', responses: { '201': { description: 'Product dibuat' } } },
    },
    '/master/research-outputs': {
      get: { tags: ['Master Data'], summary: 'List research outputs', responses: { '200': { description: 'List outputs' } } },
      post: { tags: ['Master Data'], summary: 'Create research output', responses: { '201': { description: 'Output dibuat' } } },
    },
    '/master/sustainability-indicators': {
      get: { tags: ['Master Data'], summary: 'List sustainability indicators', responses: { '200': { description: 'List indicators' } } },
      post: { tags: ['Master Data'], summary: 'Create sustainability indicator', responses: { '201': { description: 'Indicator dibuat' } } },
    },
    '/master/{resource}/{id}': {
      get: { tags: ['Master Data'], summary: 'Detail master data', responses: { '200': { description: 'Detail' } } },
      put: { tags: ['Master Data'], summary: 'Update master data', responses: { '200': { description: 'Updated' } } },
      delete: { tags: ['Master Data'], summary: 'Delete master data', responses: { '200': { description: 'Deleted' } } },
    },
    '/audit-logs': {
      get: { tags: ['Audit Log'], summary: 'List audit logs', responses: { '200': { description: 'Audit logs' } } },
    },
    '/audit-logs/{id}': {
      get: { tags: ['Audit Log'], summary: 'Detail audit log', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string', format: 'uuid' } }], responses: { '200': { description: 'Audit log detail' } } },
    },
  },
};
