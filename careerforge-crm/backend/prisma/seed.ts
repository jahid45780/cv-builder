import { PrismaClient, type Prisma } from "@prisma/client";

const prisma = new PrismaClient();

interface DefaultTemplateSeed {
  key: string;
  name: string;
  description: string;
  category: string;
  displayOrder: number;
  layoutConfig: Prisma.InputJsonObject;
}

const DEFAULT_CV_TEMPLATES: readonly DefaultTemplateSeed[] = [
  {
    key: "modern-professional",
    name: "Modern Professional",
    description: "Clean two-zone layout with balanced hierarchy and crisp indigo accents.",
    category: "modern",
    displayOrder: 1,
    layoutConfig: {
      columns: 2,
      sidebarPosition: "left",
      accentColor: "#4f46e5",
      fontFamily: "Inter",
      pageSize: "A4",
      atsOptimized: true,
    },
  },
  {
    key: "minimal-ats",
    name: "Minimal ATS",
    description:
      "Single-column semantic layout optimized for automated applicant tracking systems.",
    category: "ats",
    displayOrder: 2,
    layoutConfig: {
      columns: 1,
      sidebarPosition: "none",
      accentColor: "#1e293b",
      fontFamily: "Arial",
      pageSize: "A4",
      atsOptimized: true,
    },
  },
  {
    key: "executive",
    name: "Executive",
    description: "Refined leadership format highlighting strategic scope and measurable impact.",
    category: "executive",
    displayOrder: 3,
    layoutConfig: {
      columns: 1,
      sidebarPosition: "none",
      accentColor: "#0f172a",
      fontFamily: "Georgia",
      pageSize: "A4",
      atsOptimized: true,
    },
  },
  {
    key: "developer",
    name: "Developer",
    description:
      "Structured engineering resume emphasizing tech stack, projects, and architecture.",
    category: "technical",
    displayOrder: 4,
    layoutConfig: {
      columns: 1,
      sidebarPosition: "none",
      accentColor: "#4338ca",
      fontFamily: "JetBrains Mono",
      pageSize: "A4",
      atsOptimized: true,
    },
  },
  {
    key: "creative",
    name: "Creative",
    description: "Expressive editorial layout designed for design, product, and brand portfolios.",
    category: "creative",
    displayOrder: 5,
    layoutConfig: {
      columns: 2,
      sidebarPosition: "right",
      accentColor: "#6d28d9",
      fontFamily: "Plus Jakarta Sans",
      pageSize: "A4",
      atsOptimized: false,
    },
  },
  {
    key: "corporate",
    name: "Corporate",
    description: "Traditional formal layout suited for finance, consulting, and enterprise roles.",
    category: "corporate",
    displayOrder: 6,
    layoutConfig: {
      columns: 1,
      sidebarPosition: "none",
      accentColor: "#334155",
      fontFamily: "Calibri",
      pageSize: "A4",
      atsOptimized: true,
    },
  },
];

/**
 * Seeds only the 6 canonical system CV templates.
 * Idempotent: skips updates on any template marked `isCustomized = true`,
 * and never inserts user accounts, passwords, or personal data.
 */
async function seedTemplates(): Promise<void> {
  for (const template of DEFAULT_CV_TEMPLATES) {
    const existing = await prisma.cVTemplate.findUnique({
      where: { key: template.key },
      select: { id: true, isCustomized: true },
    });

    if (!existing) {
      await prisma.cVTemplate.create({
        data: {
          ...template,
          isSystem: true,
          isActive: true,
          isCustomized: false,
        },
      });
      continue;
    }

    if (existing.isCustomized) {
      continue;
    }

    await prisma.cVTemplate.update({
      where: { id: existing.id },
      data: {
        name: template.name,
        description: template.description,
        category: template.category,
        displayOrder: template.displayOrder,
        layoutConfig: template.layoutConfig,
      },
    });
  }
}

async function main(): Promise<void> {
  await seedTemplates();
}

main()
  .catch((error: unknown) => {
    const message = error instanceof Error ? error.message : "Unknown seed error";
    process.stderr.write(`[SEED ERROR] ${message}\n`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
