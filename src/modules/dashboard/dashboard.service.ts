import type { Request } from 'express';
import { GlobalRole, ProjectStatus } from '@prisma/client';
import { prisma } from '../../config/database';

function getDashboardKstIds(req: Request) {
  const queryKstId = typeof req.query.kstId === 'string' ? req.query.kstId : undefined;
  if (req.user?.globalRole === GlobalRole.SUPER_ADMIN || req.user?.globalRole === GlobalRole.MANAGEMENT) {
    return queryKstId ? [queryKstId] : undefined;
  }

  return queryKstId ? [queryKstId] : [];
}

function kstWhere(kstIds: string[] | undefined) {
  return kstIds ? { id: { in: kstIds } } : {};
}

function masterWhere(kstIds: string[] | undefined) {
  return kstIds ? { kstId: { in: kstIds } } : {};
}

export const dashboardService = {
  async summary(req: Request) {
    const kstIds = getDashboardKstIds(req);
    const where = masterWhere(kstIds);
    const [
      totalKst,
      activeKst,
      totalProjects,
      activeProjects,
      totalPartners,
      totalProducts,
      totalResearchOutputs,
      sustainabilityAverage,
    ] = await prisma.$transaction([
      prisma.kst.count({ where: kstWhere(kstIds) }),
      prisma.kst.count({ where: { ...kstWhere(kstIds), status: 'ACTIVE' } }),
      prisma.masterProject.count({ where }),
      prisma.masterProject.count({ where: { ...where, status: ProjectStatus.ACTIVE } }),
      prisma.masterPartner.count({ where }),
      prisma.masterProduct.count({ where }),
      prisma.masterResearchOutput.count({ where }),
      prisma.masterSustainabilityIndicator.aggregate({
        where,
        _avg: { value: true },
      }),
    ]);

    return {
      totalKst,
      activeKst,
      totalProjects,
      activeProjects,
      totalPartners,
      totalProducts,
      totalResearchOutputs,
      averageSustainabilityIndex: sustainabilityAverage._avg.value ?? 0,
    };
  },

  async kpi(req: Request) {
    const kstIds = getDashboardKstIds(req);
    const where = masterWhere(kstIds);
    const [projectTotal, activeProjects, completedProjects, partnersTotal, productsTotal, researchTotal, byType, sustainability] =
      await prisma.$transaction([
        prisma.masterProject.count({ where }),
        prisma.masterProject.count({ where: { ...where, status: ProjectStatus.ACTIVE } }),
        prisma.masterProject.count({ where: { ...where, status: ProjectStatus.COMPLETED } }),
        prisma.masterPartner.count({ where }),
        prisma.masterProduct.count({ where }),
        prisma.masterResearchOutput.count({ where }),
        prisma.masterResearchOutput.groupBy({
          by: ['type'],
          where: where as any,
          orderBy: { type: 'asc' },
          _count: { type: true },
        }),
        prisma.masterSustainabilityIndicator.aggregate({
          where,
          _avg: { value: true },
        }),
      ]);

    return {
      projects: {
        total: projectTotal,
        active: activeProjects,
        completed: completedProjects,
      },
      partners: {
        total: partnersTotal,
      },
      products: {
        total: productsTotal,
      },
      researchOutputs: {
        total: researchTotal,
        byType: (byType as any[]).map((item) => ({
          type: item.type,
          total: item._count.type,
        })),
      },
      sustainability: {
        averageIndex: sustainability._avg.value ?? 0,
      },
    };
  },

  async trends(req: Request, year: number) {
    const kstIds = getDashboardKstIds(req);
    const where = masterWhere(kstIds);

    const months = await Promise.all(
      Array.from({ length: 12 }, async (_, index) => {
        const month = index + 1;
        const start = new Date(Date.UTC(year, index, 1));
        const end = new Date(Date.UTC(year, index + 1, 1));
        const createdAt = { gte: start, lt: end };

        const [projects, partners, products, researchOutputs, sustainabilityIndicators] = await prisma.$transaction([
          prisma.masterProject.count({ where: { ...where, createdAt } }),
          prisma.masterPartner.count({ where: { ...where, createdAt } }),
          prisma.masterProduct.count({ where: { ...where, createdAt } }),
          prisma.masterResearchOutput.count({ where: { ...where, createdAt } }),
          prisma.masterSustainabilityIndicator.count({ where: { ...where, createdAt } }),
        ]);

        return {
          month,
          projects,
          partners,
          products,
          researchOutputs,
          sustainabilityIndicators,
        };
      }),
    );

    return {
      year,
      months,
    };
  },
};
