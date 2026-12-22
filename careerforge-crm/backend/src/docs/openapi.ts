import type { JsonObject } from "swagger-ui-express";

const uuidParam = (name = "id", description = "Resource UUID identifier") => ({
  name,
  in: "path",
  required: true,
  description,
  schema: { type: "string", format: "uuid" },
});

const paginationParams = [
  {
    name: "page",
    in: "query",
    required: false,
    description: "Page number (1-indexed)",
    schema: { type: "integer", minimum: 1, default: 1 },
  },
  {
    name: "limit",
    in: "query",
    required: false,
    description: "Items per page (max 100)",
    schema: { type: "integer", minimum: 1, maximum: 100, default: 20 },
  },
];

const standardErrorResponses = {
  "400": {
    description: "Validation or request format error",
    content: {
      "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } },
    },
  },
  "401": {
    description:
      "Authentication required. Protected routes fail closed until Phase 6 JWT authentication populates req.authUser.",
    content: {
      "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } },
    },
  },
  "404": {
    description: "Resource not found or not owned by authenticated user",
    content: {
      "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } },
    },
  },
  "409": {
    description: "Unique constraint conflict",
    content: {
      "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } },
    },
  },
};

const protectedSecurity = [{ bearerAuth: [] }];

export const openApiSpec: JsonObject = {
  openapi: "3.0.3",
  info: {
    title: "CareerForge CRM API",
    version: "0.2.0",
    description:
      "Modular MVC REST API for CareerForge CRM. Implements 13 backend modules including " +
      "Phase 6 JWT Authentication, rotating HttpOnly refresh cookies, session management, RBAC, " +
      "CSRF defense, and per-endpoint rate limiting. Forgot-password and email-verification " +
      "remain deferred pending dedicated token schema and email provider configuration.",
  },
  servers: [{ url: "/api/v1", description: "Versioned REST API base path" }],
  tags: [
    { name: "Health", description: "Application liveness and database readiness" },
    { name: "Auth", description: "Registration, login, rotating refresh tokens, and sessions" },
    { name: "CV Templates", description: "Public catalog of active system CV templates" },
    { name: "Users", description: "Authenticated user account and profile" },
    { name: "CVs", description: "Multi-CV management and sections" },
    { name: "Skills", description: "Reusable user skills" },
    { name: "Education", description: "Reusable education records" },
    { name: "Experiences", description: "Reusable work experience records" },
    { name: "Companies", description: "Target companies and contacts" },
    { name: "Job Applications", description: "Pipeline tracking and status transitions" },
    { name: "Saved Jobs", description: "Bookmarked job postings" },
    { name: "Interviews", description: "Interview rounds and prep checklists" },
    { name: "Career", description: "Career goals, milestones, and progress" },
    { name: "Analytics", description: "Real Prisma-backed KPI aggregations" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
        description:
          "Short-lived HS256 JWT access token returned from /auth/login and /auth/refresh. " +
          "Verified against active DB user and token version on every protected request.",
      },
      refreshCookie: {
        type: "apiKey",
        in: "cookie",
        name: "cf_refresh_token",
        description:
          "HttpOnly rotating refresh token cookie scoped to /api/v1/auth. Never returned in JSON.",
      },
    },
    schemas: {
      PaginationMeta: {
        type: "object",
        properties: {
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 20 },
          total: { type: "integer", example: 42 },
          totalPages: { type: "integer", example: 3 },
          hasNextPage: { type: "boolean", example: true },
          hasPreviousPage: { type: "boolean", example: false },
        },
        required: ["page", "limit", "total", "totalPages", "hasNextPage", "hasPreviousPage"],
      },
      SuccessResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: true },
          message: { type: "string" },
          data: { nullable: true },
          meta: {
            oneOf: [{ $ref: "#/components/schemas/PaginationMeta" }, { type: "null" }],
          },
        },
        required: ["success", "message", "data", "meta"],
      },
      ErrorResponse: {
        type: "object",
        properties: {
          success: { type: "boolean", example: false },
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "VALIDATION_ERROR" },
              message: { type: "string", example: "Invalid request payload" },
              details: { nullable: true },
            },
            required: ["code", "message"],
          },
        },
        required: ["success", "error"],
      },
      EmploymentType: {
        type: "string",
        enum: [
          "FULL_TIME",
          "PART_TIME",
          "CONTRACT",
          "FREELANCE",
          "INTERNSHIP",
          "TEMPORARY",
          "OTHER",
        ],
      },
      ApplicationStatus: {
        type: "string",
        enum: ["WISHLIST", "APPLIED", "ASSESSMENT", "INTERVIEW", "OFFER", "REJECTED", "WITHDRAWN"],
      },
      CVStatus: {
        type: "string",
        enum: ["DRAFT", "PUBLISHED", "ARCHIVED"],
      },
      InterviewType: {
        type: "string",
        enum: [
          "PHONE_SCREEN",
          "TECHNICAL",
          "SYSTEM_DESIGN",
          "BEHAVIORAL",
          "PANEL",
          "FINAL",
          "OTHER",
        ],
      },
      InterviewOutcome: {
        type: "string",
        enum: ["PENDING", "PASSED", "FAILED", "RESCHEDULED", "CANCELLED"],
      },
      GoalStatus: {
        type: "string",
        enum: ["NOT_STARTED", "IN_PROGRESS", "COMPLETED", "PAUSED"],
      },
      SavedJobInput: {
        type: "object",
        required: ["companyName", "jobTitle"],
        properties: {
          companyId: { type: "string", format: "uuid", nullable: true },
          companyName: { type: "string", minLength: 1, maxLength: 180 },
          jobTitle: { type: "string", minLength: 1, maxLength: 200 },
          jobUrl: { type: "string", format: "uri", maxLength: 1500, nullable: true },
          location: { type: "string", maxLength: 180, nullable: true },
          employmentType: {
            allOf: [{ $ref: "#/components/schemas/EmploymentType" }],
            nullable: true,
          },
          salaryMin: { type: "integer", minimum: 0, nullable: true },
          salaryMax: { type: "integer", minimum: 0, nullable: true },
          salaryCurrency: { type: "string", pattern: "^[A-Z]{3}$", nullable: true },
          source: { type: "string", maxLength: 100, nullable: true },
          notes: { type: "string", maxLength: 10000, nullable: true },
        },
      },
      SavedJobDTO: {
        allOf: [
          { $ref: "#/components/schemas/SavedJobInput" },
          {
            type: "object",
            properties: {
              id: { type: "string", format: "uuid" },
              createdAt: { type: "string", format: "date-time" },
              updatedAt: { type: "string", format: "date-time" },
            },
            required: ["id", "companyName", "jobTitle", "createdAt", "updatedAt"],
          },
        ],
      },
      CompanyInput: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", minLength: 1, maxLength: 180 },
          website: { type: "string", format: "uri", maxLength: 1500, nullable: true },
          industry: { type: "string", maxLength: 120, nullable: true },
          location: { type: "string", maxLength: 180, nullable: true },
          contactName: { type: "string", maxLength: 150, nullable: true },
          contactEmail: { type: "string", format: "email", maxLength: 255, nullable: true },
          contactPhone: { type: "string", maxLength: 40, nullable: true },
          notes: { type: "string", maxLength: 5000, nullable: true },
        },
      },
      JobApplicationInput: {
        type: "object",
        required: ["companyName", "jobTitle"],
        properties: {
          companyId: { type: "string", format: "uuid", nullable: true },
          cvId: { type: "string", format: "uuid", nullable: true },
          companyName: { type: "string", minLength: 1, maxLength: 180 },
          jobTitle: { type: "string", minLength: 1, maxLength: 200 },
          jobDescription: { type: "string", maxLength: 20000, nullable: true },
          jobUrl: { type: "string", format: "uri", maxLength: 1500, nullable: true },
          location: { type: "string", maxLength: 180, nullable: true },
          employmentType: {
            allOf: [{ $ref: "#/components/schemas/EmploymentType" }],
            nullable: true,
          },
          salaryMin: { type: "integer", minimum: 0, nullable: true },
          salaryMax: { type: "integer", minimum: 0, nullable: true },
          salaryCurrency: { type: "string", pattern: "^[A-Z]{3}$", nullable: true },
          status: { $ref: "#/components/schemas/ApplicationStatus" },
          positionOrder: { type: "integer", minimum: 0 },
          appliedAt: { type: "string", format: "date-time", nullable: true },
          notes: { type: "string", maxLength: 10000, nullable: true },
        },
      },
      JobApplicationStatusInput: {
        type: "object",
        required: ["status"],
        properties: {
          status: { $ref: "#/components/schemas/ApplicationStatus" },
          positionOrder: { type: "integer", minimum: 0 },
          appliedAt: { type: "string", format: "date-time", nullable: true },
        },
      },
      InterviewInput: {
        type: "object",
        required: ["jobApplicationId", "roundTitle", "scheduledAt"],
        properties: {
          jobApplicationId: { type: "string", format: "uuid" },
          roundTitle: { type: "string", minLength: 1, maxLength: 150 },
          type: { $ref: "#/components/schemas/InterviewType" },
          scheduledAt: { type: "string", format: "date-time" },
          durationMinutes: { type: "integer", minimum: 5, maximum: 480, nullable: true },
          meetingUrl: { type: "string", format: "uri", maxLength: 1500, nullable: true },
          location: { type: "string", maxLength: 250, nullable: true },
          interviewerNames: { type: "array", items: { type: "string" } },
          notes: { type: "string", maxLength: 10000, nullable: true },
          prepChecklist: {
            type: "array",
            nullable: true,
            items: {
              type: "object",
              required: ["label", "completed"],
              properties: {
                label: { type: "string", maxLength: 200 },
                completed: { type: "boolean" },
              },
            },
          },
          outcome: { $ref: "#/components/schemas/InterviewOutcome" },
        },
      },
      CVInput: {
        type: "object",
        required: ["templateId", "title"],
        properties: {
          templateId: { type: "string", format: "uuid" },
          title: { type: "string", minLength: 1, maxLength: 180 },
          slug: { type: "string", maxLength: 180 },
          summary: { type: "string", nullable: true },
          isDefault: { type: "boolean" },
          status: { $ref: "#/components/schemas/CVStatus" },
        },
      },
      CareerGoalInput: {
        type: "object",
        required: ["title"],
        properties: {
          title: { type: "string", minLength: 1, maxLength: 200 },
          description: { type: "string", maxLength: 5000, nullable: true },
          category: { type: "string", maxLength: 80, nullable: true },
          status: { $ref: "#/components/schemas/GoalStatus" },
          progressPercent: { type: "integer", minimum: 0, maximum: 100 },
          targetDate: { type: "string", format: "date-time", nullable: true },
        },
      },
      CareerMilestoneInput: {
        type: "object",
        required: ["goalId", "title"],
        properties: {
          goalId: { type: "string", format: "uuid" },
          title: { type: "string", minLength: 1, maxLength: 200 },
          description: { type: "string", maxLength: 5000, nullable: true },
          dueDate: { type: "string", format: "date-time", nullable: true },
          isCompleted: { type: "boolean" },
          displayOrder: { type: "integer", minimum: 0 },
        },
      },
      AuthUserDTO: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          name: { type: "string" },
          email: { type: "string", format: "email" },
          role: { type: "string", enum: ["USER", "ADMIN"] },
          isActive: { type: "boolean" },
          emailVerifiedAt: { type: "string", format: "date-time", nullable: true },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
        required: ["id", "name", "email", "role", "isActive", "createdAt", "updatedAt"],
      },
      RegisterInput: {
        type: "object",
        additionalProperties: false,
        required: ["name", "email", "password"],
        properties: {
          name: { type: "string", minLength: 2, maxLength: 150 },
          email: { type: "string", format: "email", maxLength: 255 },
          password: {
            type: "string",
            minLength: 10,
            maxLength: 128,
            description: "Requires uppercase, lowercase, number, and special character.",
          },
        },
      },
      LoginInput: {
        type: "object",
        additionalProperties: false,
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email", maxLength: 255 },
          password: { type: "string", minLength: 1, maxLength: 128 },
        },
      },
      ChangePasswordInput: {
        type: "object",
        additionalProperties: false,
        required: ["currentPassword", "newPassword"],
        properties: {
          currentPassword: { type: "string", minLength: 1, maxLength: 128 },
          newPassword: { type: "string", minLength: 10, maxLength: 128 },
        },
      },
      SessionDTO: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          familyId: { type: "string", format: "uuid" },
          userAgent: { type: "string", nullable: true },
          ipAddress: { type: "string", nullable: true },
          expiresAt: { type: "string", format: "date-time" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
          isCurrent: { type: "boolean" },
        },
        required: ["id", "familyId", "expiresAt", "createdAt", "updatedAt", "isCurrent"],
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Health"],
        summary: "API liveness and PostgreSQL connectivity status",
        responses: {
          "200": {
            description: "API is running",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/SuccessResponse" } },
            },
          },
        },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Auth"],
        summary: "Register a standard user account (rate limited: 10/hour)",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/RegisterInput" } },
          },
        },
        responses: {
          "201": { description: "Account created with USER role" },
          "400": standardErrorResponses["400"],
          "409": standardErrorResponses["409"],
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Auth"],
        summary:
          "Authenticate user, return access JWT, set HttpOnly refresh cookie (rate limited: 10/15m)",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/LoginInput" } },
          },
        },
        responses: {
          "200": { description: "Login successful; sets cf_refresh_token HttpOnly cookie" },
          "400": standardErrorResponses["400"],
          "401": { description: "Invalid email or password" },
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
    "/auth/refresh": {
      post: {
        tags: ["Auth"],
        summary:
          "Rotate refresh token cookie and issue new access JWT (requires X-Requested-With CSRF header; 30/15m)",
        security: [{ refreshCookie: [] }],
        parameters: [
          {
            name: "X-Requested-With",
            in: "header",
            required: true,
            description:
              "Required CSRF defense header (must match allowed Origin when Origin is sent).",
            schema: { type: "string", example: "XMLHttpRequest" },
          },
        ],
        responses: {
          "200": { description: "Token rotated and new access JWT issued" },
          "401": { description: "Missing, expired, invalid, or reused refresh token" },
          "403": { description: "CSRF validation failed" },
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
    "/auth/logout": {
      post: {
        tags: ["Auth"],
        summary:
          "Revoke current refresh-token session and clear cookie (requires X-Requested-With CSRF header)",
        security: [{ refreshCookie: [] }],
        parameters: [
          {
            name: "X-Requested-With",
            in: "header",
            required: true,
            schema: { type: "string", example: "XMLHttpRequest" },
          },
        ],
        responses: {
          "200": { description: "Logged out and cookie cleared" },
          "403": { description: "CSRF validation failed" },
        },
      },
    },
    "/auth/logout-all": {
      post: {
        tags: ["Auth"],
        summary:
          "Revoke all active sessions and bump token version to invalidate active access JWTs",
        security: protectedSecurity,
        responses: {
          "200": { description: "All sessions revoked" },
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/auth/me": {
      get: {
        tags: ["Auth"],
        summary: "Return authenticated user info without internal security fields",
        security: protectedSecurity,
        responses: {
          "200": {
            description: "Authenticated user retrieved",
            content: {
              "application/json": {
                schema: {
                  allOf: [
                    { $ref: "#/components/schemas/SuccessResponse" },
                    { properties: { data: { $ref: "#/components/schemas/AuthUserDTO" } } },
                  ],
                },
              },
            },
          },
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/auth/change-password": {
      patch: {
        tags: ["Auth"],
        summary: "Change password and revoke all active sessions (rate limited: 5/15m)",
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ChangePasswordInput" } },
          },
        },
        responses: {
          "200": { description: "Password changed; all sessions revoked" },
          "400": standardErrorResponses["400"],
          "401": standardErrorResponses["401"],
          "429": { description: "Rate limit exceeded" },
        },
      },
    },
    "/auth/sessions": {
      get: {
        tags: ["Auth"],
        summary: "List active sessions for the authenticated user (safe metadata only)",
        security: protectedSecurity,
        responses: {
          "200": { description: "Active sessions retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/auth/sessions/{id}": {
      delete: {
        tags: ["Auth"],
        summary: "Revoke a specific active session owned by the authenticated user",
        security: protectedSecurity,
        parameters: [uuidParam("id", "Refresh token session UUID")],
        responses: {
          "200": { description: "Session revoked" },
          "400": standardErrorResponses["400"],
          "401": standardErrorResponses["401"],
          "404": standardErrorResponses["404"],
        },
      },
    },
    "/cv-templates": {
      get: {
        tags: ["CV Templates"],
        summary: "List active system CV templates (public)",
        parameters: [
          { name: "category", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": {
            description: "Templates retrieved",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/SuccessResponse" } },
            },
          },
        },
      },
    },
    "/cv-templates/categories": {
      get: {
        tags: ["CV Templates"],
        summary: "List distinct active CV template categories (public)",
        responses: { "200": { description: "Categories retrieved" } },
      },
    },
    "/cv-templates/{idOrKey}": {
      get: {
        tags: ["CV Templates"],
        summary: "Get template by UUID or unique key (public)",
        parameters: [{ name: "idOrKey", in: "path", required: true, schema: { type: "string" } }],
        responses: {
          "200": { description: "Template retrieved" },
          "404": standardErrorResponses["404"],
        },
      },
    },
    "/users/me": {
      get: {
        tags: ["Users"],
        summary: "Get authenticated user account",
        security: protectedSecurity,
        responses: {
          "200": { description: "User account retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      patch: {
        tags: ["Users"],
        summary: "Update authenticated user account",
        security: protectedSecurity,
        responses: {
          "200": { description: "User account updated" },
          "400": standardErrorResponses["400"],
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/users/profile": {
      get: {
        tags: ["Users"],
        summary: "Get authenticated user profile",
        security: protectedSecurity,
        responses: {
          "200": { description: "User profile retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      put: {
        tags: ["Users"],
        summary: "Create or update authenticated user profile",
        security: protectedSecurity,
        responses: {
          "200": { description: "User profile saved" },
          "400": standardErrorResponses["400"],
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/cvs": {
      get: {
        tags: ["CVs"],
        summary: "List user CVs (paginated)",
        security: protectedSecurity,
        parameters: [
          ...paginationParams,
          { name: "status", in: "query", schema: { $ref: "#/components/schemas/CVStatus" } },
          { name: "search", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "CVs retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      post: {
        tags: ["CVs"],
        summary: "Create a CV",
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: { "application/json": { schema: { $ref: "#/components/schemas/CVInput" } } },
        },
        responses: {
          "201": { description: "CV created" },
          "400": standardErrorResponses["400"],
          "401": standardErrorResponses["401"],
          "409": standardErrorResponses["409"],
        },
      },
    },
    "/cvs/{id}": {
      get: {
        tags: ["CVs"],
        summary: "Get CV with sections",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "CV retrieved" }, ...standardErrorResponses },
      },
      patch: {
        tags: ["CVs"],
        summary: "Update CV",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "CV updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["CVs"],
        summary: "Soft-delete CV",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "CV deleted" }, ...standardErrorResponses },
      },
    },
    "/cvs/{id}/duplicate": {
      post: {
        tags: ["CVs"],
        summary: "Duplicate CV and its sections transactionally",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "201": { description: "CV duplicated" }, ...standardErrorResponses },
      },
    },
    "/cvs/{id}/template": {
      patch: {
        tags: ["CVs"],
        summary: "Switch CV template",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Template switched" }, ...standardErrorResponses },
      },
    },
    "/cvs/{id}/sections": {
      post: {
        tags: ["CVs"],
        summary: "Add section to CV",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "201": { description: "Section created" }, ...standardErrorResponses },
      },
    },
    "/cvs/{id}/sections/reorder": {
      patch: {
        tags: ["CVs"],
        summary: "Reorder CV sections transactionally",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Sections reordered" }, ...standardErrorResponses },
      },
    },
    "/cvs/{id}/sections/{sectionId}": {
      patch: {
        tags: ["CVs"],
        summary: "Update CV section",
        security: protectedSecurity,
        parameters: [uuidParam(), uuidParam("sectionId", "CV section UUID")],
        responses: { "200": { description: "Section updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["CVs"],
        summary: "Delete CV section",
        security: protectedSecurity,
        parameters: [uuidParam(), uuidParam("sectionId", "CV section UUID")],
        responses: { "200": { description: "Section deleted" }, ...standardErrorResponses },
      },
    },
    "/skills": {
      get: {
        tags: ["Skills"],
        summary: "List user skills",
        security: protectedSecurity,
        responses: {
          "200": { description: "Skills retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      post: {
        tags: ["Skills"],
        summary: "Create skill",
        security: protectedSecurity,
        responses: { "201": { description: "Skill created" }, ...standardErrorResponses },
      },
    },
    "/skills/{id}": {
      patch: {
        tags: ["Skills"],
        summary: "Update skill",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Skill updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["Skills"],
        summary: "Delete skill",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Skill deleted" }, ...standardErrorResponses },
      },
    },
    "/education": {
      get: {
        tags: ["Education"],
        summary: "List education records",
        security: protectedSecurity,
        responses: {
          "200": { description: "Education records retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      post: {
        tags: ["Education"],
        summary: "Create education record",
        security: protectedSecurity,
        responses: {
          "201": { description: "Education record created" },
          ...standardErrorResponses,
        },
      },
    },
    "/education/{id}": {
      patch: {
        tags: ["Education"],
        summary: "Update education record",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: {
          "200": { description: "Education record updated" },
          ...standardErrorResponses,
        },
      },
      delete: {
        tags: ["Education"],
        summary: "Delete education record",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: {
          "200": { description: "Education record deleted" },
          ...standardErrorResponses,
        },
      },
    },
    "/experiences": {
      get: {
        tags: ["Experiences"],
        summary: "List work experiences",
        security: protectedSecurity,
        responses: {
          "200": { description: "Work experiences retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      post: {
        tags: ["Experiences"],
        summary: "Create work experience",
        security: protectedSecurity,
        responses: { "201": { description: "Work experience created" }, ...standardErrorResponses },
      },
    },
    "/experiences/{id}": {
      patch: {
        tags: ["Experiences"],
        summary: "Update work experience",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Work experience updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["Experiences"],
        summary: "Delete work experience",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Work experience deleted" }, ...standardErrorResponses },
      },
    },
    "/companies": {
      get: {
        tags: ["Companies"],
        summary: "List companies (paginated)",
        security: protectedSecurity,
        parameters: [
          ...paginationParams,
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "industry", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Companies retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      post: {
        tags: ["Companies"],
        summary: "Create company",
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CompanyInput" } },
          },
        },
        responses: { "201": { description: "Company created" }, ...standardErrorResponses },
      },
    },
    "/companies/{id}": {
      get: {
        tags: ["Companies"],
        summary: "Get company",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Company retrieved" }, ...standardErrorResponses },
      },
      patch: {
        tags: ["Companies"],
        summary: "Update company",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Company updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["Companies"],
        summary: "Soft-delete company",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Company deleted" }, ...standardErrorResponses },
      },
    },
    "/job-applications": {
      get: {
        tags: ["Job Applications"],
        summary: "List job applications (paginated, filterable, sortable)",
        security: protectedSecurity,
        parameters: [
          ...paginationParams,
          {
            name: "status",
            in: "query",
            schema: { $ref: "#/components/schemas/ApplicationStatus" },
          },
          { name: "companyId", in: "query", schema: { type: "string", format: "uuid" } },
          {
            name: "employmentType",
            in: "query",
            schema: { $ref: "#/components/schemas/EmploymentType" },
          },
          { name: "search", in: "query", schema: { type: "string" } },
          {
            name: "sortBy",
            in: "query",
            schema: {
              type: "string",
              enum: ["createdAt", "updatedAt", "appliedAt", "positionOrder"],
            },
          },
          { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"] } },
        ],
        responses: {
          "200": { description: "Job applications retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      post: {
        tags: ["Job Applications"],
        summary: "Create job application",
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/JobApplicationInput" } },
          },
        },
        responses: { "201": { description: "Job application created" }, ...standardErrorResponses },
      },
    },
    "/job-applications/{id}": {
      get: {
        tags: ["Job Applications"],
        summary: "Get job application",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: {
          "200": { description: "Job application retrieved" },
          ...standardErrorResponses,
        },
      },
      patch: {
        tags: ["Job Applications"],
        summary: "Update job application",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Job application updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["Job Applications"],
        summary: "Soft-delete job application",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Job application deleted" }, ...standardErrorResponses },
      },
    },
    "/job-applications/{id}/status": {
      patch: {
        tags: ["Job Applications"],
        summary: "Update job application pipeline status and position",
        security: protectedSecurity,
        parameters: [uuidParam()],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/JobApplicationStatusInput" },
            },
          },
        },
        responses: { "200": { description: "Status updated" }, ...standardErrorResponses },
      },
    },
    "/saved-jobs": {
      get: {
        tags: ["Saved Jobs"],
        summary: "List saved jobs (paginated, filterable, sortable)",
        security: protectedSecurity,
        parameters: [
          ...paginationParams,
          { name: "companyId", in: "query", schema: { type: "string", format: "uuid" } },
          {
            name: "employmentType",
            in: "query",
            schema: { $ref: "#/components/schemas/EmploymentType" },
          },
          { name: "source", in: "query", schema: { type: "string", maxLength: 100 } },
          { name: "search", in: "query", schema: { type: "string", maxLength: 120 } },
          {
            name: "sortBy",
            in: "query",
            schema: { type: "string", enum: ["createdAt", "updatedAt", "companyName", "jobTitle"] },
          },
          { name: "sortOrder", in: "query", schema: { type: "string", enum: ["asc", "desc"] } },
        ],
        responses: {
          "200": {
            description: "Saved jobs retrieved",
            content: {
              "application/json": { schema: { $ref: "#/components/schemas/SuccessResponse" } },
            },
          },
          "400": standardErrorResponses["400"],
          "401": standardErrorResponses["401"],
        },
      },
      post: {
        tags: ["Saved Jobs"],
        summary: "Save a job posting",
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/SavedJobInput" } },
          },
        },
        responses: {
          "201": {
            description: "Saved job created",
            content: {
              "application/json": {
                schema: {
                  allOf: [
                    { $ref: "#/components/schemas/SuccessResponse" },
                    { properties: { data: { $ref: "#/components/schemas/SavedJobDTO" } } },
                  ],
                },
              },
            },
          },
          ...standardErrorResponses,
        },
      },
    },
    "/saved-jobs/{id}": {
      get: {
        tags: ["Saved Jobs"],
        summary: "Get saved job details",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Saved job retrieved" }, ...standardErrorResponses },
      },
      patch: {
        tags: ["Saved Jobs"],
        summary: "Update saved job",
        security: protectedSecurity,
        parameters: [uuidParam()],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/SavedJobInput" } },
          },
        },
        responses: { "200": { description: "Saved job updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["Saved Jobs"],
        summary: "Delete saved job",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Saved job deleted" }, ...standardErrorResponses },
      },
    },
    "/interviews": {
      get: {
        tags: ["Interviews"],
        summary: "List interviews (paginated, filterable)",
        security: protectedSecurity,
        parameters: [
          ...paginationParams,
          { name: "jobApplicationId", in: "query", schema: { type: "string", format: "uuid" } },
          {
            name: "outcome",
            in: "query",
            schema: { $ref: "#/components/schemas/InterviewOutcome" },
          },
          { name: "type", in: "query", schema: { $ref: "#/components/schemas/InterviewType" } },
          { name: "upcoming", in: "query", schema: { type: "string", enum: ["true", "false"] } },
        ],
        responses: {
          "200": { description: "Interviews retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      post: {
        tags: ["Interviews"],
        summary: "Schedule an interview",
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/InterviewInput" } },
          },
        },
        responses: { "201": { description: "Interview created" }, ...standardErrorResponses },
      },
    },
    "/interviews/{id}": {
      get: {
        tags: ["Interviews"],
        summary: "Get interview details",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Interview retrieved" }, ...standardErrorResponses },
      },
      patch: {
        tags: ["Interviews"],
        summary: "Update interview",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Interview updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["Interviews"],
        summary: "Soft-delete interview",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Interview deleted" }, ...standardErrorResponses },
      },
    },
    "/career/progress": {
      get: {
        tags: ["Career"],
        summary: "Get career goals and milestone progress summary",
        security: protectedSecurity,
        responses: {
          "200": { description: "Progress summary retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/career/goals": {
      get: {
        tags: ["Career"],
        summary: "List career goals (paginated)",
        security: protectedSecurity,
        parameters: [
          ...paginationParams,
          { name: "status", in: "query", schema: { $ref: "#/components/schemas/GoalStatus" } },
          { name: "category", in: "query", schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Goals retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
      post: {
        tags: ["Career"],
        summary: "Create career goal",
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CareerGoalInput" } },
          },
        },
        responses: { "201": { description: "Goal created" }, ...standardErrorResponses },
      },
    },
    "/career/goals/{id}": {
      get: {
        tags: ["Career"],
        summary: "Get career goal with milestones",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Goal retrieved" }, ...standardErrorResponses },
      },
      patch: {
        tags: ["Career"],
        summary: "Update career goal",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Goal updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["Career"],
        summary: "Soft-delete career goal",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Goal deleted" }, ...standardErrorResponses },
      },
    },
    "/career/goals/{goalId}/milestones": {
      get: {
        tags: ["Career"],
        summary: "List milestones for a career goal",
        security: protectedSecurity,
        parameters: [uuidParam("goalId", "Career goal UUID")],
        responses: { "200": { description: "Milestones retrieved" }, ...standardErrorResponses },
      },
    },
    "/career/milestones": {
      post: {
        tags: ["Career"],
        summary: "Create career milestone (recalculates parent goal progress)",
        security: protectedSecurity,
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/CareerMilestoneInput" } },
          },
        },
        responses: { "201": { description: "Milestone created" }, ...standardErrorResponses },
      },
    },
    "/career/milestones/{id}": {
      patch: {
        tags: ["Career"],
        summary: "Update milestone (recalculates parent goal progress)",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Milestone updated" }, ...standardErrorResponses },
      },
      delete: {
        tags: ["Career"],
        summary: "Delete milestone (recalculates parent goal progress)",
        security: protectedSecurity,
        parameters: [uuidParam()],
        responses: { "200": { description: "Milestone deleted" }, ...standardErrorResponses },
      },
    },
    "/analytics/overview": {
      get: {
        tags: ["Analytics"],
        summary: "Get overall dashboard analytics",
        security: protectedSecurity,
        responses: {
          "200": { description: "Overview analytics retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/analytics/cvs": {
      get: {
        tags: ["Analytics"],
        summary: "Get CV analytics breakdown",
        security: protectedSecurity,
        responses: {
          "200": { description: "CV analytics retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/analytics/applications": {
      get: {
        tags: ["Analytics"],
        summary: "Get application pipeline analytics",
        security: protectedSecurity,
        parameters: [
          {
            name: "days",
            in: "query",
            schema: { type: "integer", minimum: 1, maximum: 365, default: 30 },
          },
        ],
        responses: {
          "200": { description: "Application analytics retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/analytics/interviews": {
      get: {
        tags: ["Analytics"],
        summary: "Get interview analytics breakdown",
        security: protectedSecurity,
        responses: {
          "200": { description: "Interview analytics retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
    },
    "/analytics/career": {
      get: {
        tags: ["Analytics"],
        summary: "Get career goals and milestones analytics",
        security: protectedSecurity,
        responses: {
          "200": { description: "Career analytics retrieved" },
          "401": standardErrorResponses["401"],
        },
      },
    },
  },
};
