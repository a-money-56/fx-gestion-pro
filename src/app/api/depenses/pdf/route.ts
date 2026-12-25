import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import React from 'react';
import { renderToBuffer } from '@react-pdf/renderer';
import DepensesReport from '@/components/pdf/DepensesReport';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { dateDebut, dateFin } = body;

    // Récupérer les dépenses de la période
    const depenses = await prisma.depense.findMany({
      where: {
        dateDepense: {
          gte: new Date(dateDebut),
          lte: new Date(dateFin),
        },
      },
      orderBy: { dateDepense: 'desc' },
    });

    // Formater la période pour le titre
    const formatDate = (date: Date) => date.toLocaleDateString('fr-FR');
    const periode = `${formatDate(new Date(dateDebut))} au ${formatDate(new Date(dateFin))}`;

    // ✅ Convertir les dates Prisma (Date) en strings ISO + gérer les null pour description
    const depensesFormatees = depenses.map(d => ({
      id: d.id,
      categorie: d.categorie,
      montant: d.montant,
      dateDepense: d.dateDepense.toISOString(),
      description: d.description || '', // Convertir null en chaîne vide
    }));

    // Générer le PDF (assertion de type nécessaire car conflit React navigateur vs react-pdf)
    const pdfBuffer = await renderToBuffer(
      React.createElement(DepensesReport, { depenses: depensesFormatees, periode }) as unknown as React.ReactElement
    );

    // Renvoyer le PDF au navigateur (conversion Buffer -> Uint8Array pour compatibilité NextResponse)
    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="rapport-depenses-${Date.now()}.pdf"`,
      },
    });
  } catch (error) {
    console.error('Erreur génération PDF:', error);
    return NextResponse.json({ error: 'Erreur lors de la génération du PDF' }, { status: 500 });
  }
}