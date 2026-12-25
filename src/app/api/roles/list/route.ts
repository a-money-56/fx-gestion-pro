import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/apiAuth';

export async function GET(request: NextRequest) {
  const { user, error } = await authenticateRequest(request);
  if (error) return error;
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 });

  try {
    // 1. Récupérer tous les postes uniques utilisés par les employés de cette entreprise
    const employees = await prisma.utilisateur.findMany({
      where: { entrepriseId: user.entrepriseId! },
      select: { poste: true, role: true },
      distinct: ['poste', 'role']
    });

    const dynamicRoles = new Set<string>();
    
    employees.forEach(emp => {
      if (emp.poste) dynamicRoles.add(emp.poste);
      if (emp.role && emp.role !== 'employe') dynamicRoles.add(emp.role); // On exclut le rôle générique 'employe' sauf si nécessaire
    });

    // 2. Ajouter les rôles standards/systèmes (pour permettre de créer des workflows même sans employés correspondants encore)
    const standardRoles = [
      'ADMIN', 
      'DG', 
      'COMPTABLE', 
      'RESPONSABLE_ACHAT', 
      'CHEF_SERVICE',
      'DIRECTEUR_TECHNIQUE'
    ];

    standardRoles.forEach(r => dynamicRoles.add(r));

    return NextResponse.json(Array.from(dynamicRoles).sort());

  } catch (err: any) {
    console.error('Erreur récupération rôles:', err);
    return NextResponse.json([]);
  }
}