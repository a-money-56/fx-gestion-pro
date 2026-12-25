'use client';

import React, { forwardRef } from 'react';

interface FactureData {
  numero: string;
  dateFacture: string;
  dateEcheance: string | null;
  clientNom: string;
  lignes: any[];
  totalHt: number;
  totalTva: number;
  totalTtc: number;
  statutPaiement: string;
}

export const FactureTemplate = forwardRef<HTMLDivElement, { data: FactureData }>(({ data }, ref) => {
  const formatDate = (d: string | null) => d ? new Date(d).toLocaleDateString('fr-FR') : '...';

  // Détermination du tampon selon le statut
  const getStatutBadge = () => {
    switch(data.statutPaiement) {
      case 'reglee':
        return { text: 'RÉGLÉE', color: '#16A34A', bgColor: 'rgba(22, 163, 74, 0.1)' };
      case 'partiellement_reglee':
        return { text: 'PARTIELLEMENT RÉGLÉE', color: '#D97706', bgColor: 'rgba(217, 119, 6, 0.1)' };
      case 'non_reglee':
      default:
        return { text: 'NON RÉGLÉE', color: '#DC2626', bgColor: 'rgba(220, 38, 38, 0.1)' };
    }
  };

  const statutBadge = getStatutBadge();

  return (
    <div
      ref={ref}
      style={{
        position: 'absolute',
        left: '-9999px',
        top: 0,
        width: '210mm',
        minHeight: '297mm',
        padding: '15mm',
        backgroundColor: 'white',
        fontFamily: 'Arial, sans-serif',
        fontSize: '11px',
        color: '#000'
      }}
    >
      {/* === EN-TÊTE === */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '20px' }}>
        <div>
          <h1 style={{ fontSize: '22px', fontWeight: 'bold', margin: 0, color: '#000' }}>Pole s.a.r.l</h1>
          <p style={{ margin: '4px 0', fontSize: '10px' }}>Akwa rue castelnau<br/>Douala, Cameroun</p>
          <p style={{ margin: '4px 0', fontSize: '10px' }}>polegeneralsarl@gmail.com<br/>656653038 / 682835427</p>
        </div>
        <img
          src="/logo.png"
          alt="Logo"
          style={{ width: '100px', height: 'auto' }}
          onError={(e) => { (e.target as HTMLImageElement).style.visibility = 'hidden'; }}
        />
      </div>

      {/* === BLOCS D'INFORMATION === */}
      <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px', fontSize: '10px' }}>
        <tbody>
          <tr>
            <td style={{ width: '50%', backgroundColor: '#F2F2F2', padding: '12px', border: '1px solid #ccc', verticalAlign: 'top' }}>
              <p style={{ margin: '8px 0', textAlign: 'right' }}><strong>Date d'émission</strong> : {formatDate(data.dateFacture)}</p>
              <p style={{ margin: '8px 0', textAlign: 'right' }}><strong>Émis par</strong> : Pole general sarl</p>
              <p style={{ margin: '8px 0', textAlign: 'right' }}><strong>Délai de livraison</strong> : À la réception de la commande</p>
              <p style={{ margin: '8px 0', textAlign: 'right' }}><strong>Mode de livraison</strong> : Physique</p>
            </td>
            <td style={{ width: '50%', padding: '12px', verticalAlign: 'top' }}>
              <p style={{ margin: '0 0 12px 0', fontSize: '12px', textDecoration: 'underline' }}><strong>Destinataire / client</strong></p>
              <p style={{ margin: '8px 0' }}><strong>Nom :</strong> {data.clientNom}</p>
              <p style={{ margin: '8px 0' }}><strong>Adresse :</strong> Douala, Cameroun</p>
            </td>
          </tr>
        </tbody>
      </table>

      {/* === TITRE === */}
      <h2 style={{ textAlign: 'center', fontSize: '18px', fontWeight: 'bold', margin: '20px 0' }}>
        Facture n°{data.numero}
      </h2>

      {/* === TABLEAU === */}
      <table style={{ width: '100%', borderCollapse: 'collapse', border: '1px solid #000', marginBottom: '20px' }}>
        <thead>
          <tr style={{ backgroundColor: '#C00000', color: 'white' }}>
            <th style={{ padding: '8px', border: '1px solid #000', textAlign: 'center' }}>Désignation des produits ou prestations</th>
            <th style={{ padding: '8px', border: '1px solid #000', textAlign: 'center', width: '60px' }}>Quantité</th>
            <th style={{ padding: '8px', border: '1px solid #000', textAlign: 'center', width: '60px' }}>Unité</th>
            <th style={{ padding: '8px', border: '1px solid #000', textAlign: 'center', width: '100px' }}>Prix unitaire HT<br/>(en fcfa)</th>
            <th style={{ padding: '8px', border: '1px solid #000', textAlign: 'center', width: '100px' }}>TOTAL HT<br/>(en fcfa)</th>
          </tr>
        </thead>
        <tbody>
          {/* ✅ AFFICHAGE DYNAMIQUE : On mappe UNIQUEMENT les lignes réelles */}
          {data.lignes.map((ligne, index) => (
            <tr key={index}>
              <td style={{ padding: '8px', border: '1px solid #000' }}>{ligne.designation}</td>
              <td style={{ padding: '8px', border: '1px solid #000', textAlign: 'center' }}>{ligne.quantite}</td>
              <td style={{ padding: '8px', border: '1px solid #000', textAlign: 'center' }}>unité</td>
              <td style={{ padding: '8px', border: '1px solid #000', textAlign: 'right' }}>
                {new Intl.NumberFormat('fr-FR').format(ligne.prixUnitaire)}
              </td>
              <td style={{ padding: '8px', border: '1px solid #000', textAlign: 'right' }}>
                {new Intl.NumberFormat('fr-FR').format(ligne.totalLigne ?? ligne.total)}
              </td>
            </tr>
          ))}
          
          {/* ✅ SUPPRESSION DES LIGNES VIDES FORCÉES 
              Si vous aviez un bloc Array.from(...) ici, supprimez-le complètement.
              Le tableau s'arrêtera net après la dernière ligne réelle. */}

          <tr>
            <td colSpan={4} style={{ padding: '8px', border: '1px solid #000', textAlign: 'right', fontWeight: 'bold' }}>TOTAL HT</td>
            <td style={{ padding: '8px', border: '1px solid #000', textAlign: 'right', fontWeight: 'bold' }}>
              {new Intl.NumberFormat('fr-FR').format(data.totalHt)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* === PIED DE PAGE === */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px', fontSize: '11px', position: 'relative' }}>
        <div style={{ width: '60%' }}>
          <p style={{ margin: '0 0 15px 0' }}>Offre valable jusqu'au {formatDate(data.dateEcheance)}</p>
          <p style={{ margin: 0, fontWeight: 'bold', marginBottom: '10px' }}>Signature & Cachet :</p>
          
          {/* Signature et Cachet réels - Empilés verticalement sur la même colonne */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            gap: '5px', // Petit espace vertical entre la signature et le cachet
            marginTop: '5px'
          }}>
            {/* Signature en premier */}
            <img
              src="/signature.png"
              alt="Signature"
              style={{
                width: '130px',
                height: '70px',
                objectFit: 'contain',
                display: 'block'
              }}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
                const fallback = document.createElement('div');
                fallback.style.cssText = 'width:130px; height:50px; border-bottom:1px solid #000;';
                (e.target as HTMLImageElement).parentNode?.insertBefore(fallback, (e.target as HTMLImageElement).nextSibling);
              }}
            />

            {/* Cachet légèrement en dessous de la signature */}
            <img
              src="/cachet-pole.png"
              alt="Cachet"
              style={{
                width: '110px',
                height: '110px',
                objectFit: 'contain',
                display: 'block',
                marginLeft: '10px' // Léger décalage vers la droite pour un effet naturel (mettez '0px' pour un alignement parfait)
              }}
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
                const fallback = document.createElement('div');
                fallback.style.cssText = 'width:110px; height:110px; border:2px solid #004488; border-radius:50%; color:#004488; display:flex; align-items:center; justify-content:center; text-align:center; font-size:9px; font-weight:bold;';
                fallback.innerText = 'POLE GENERAL SARL\nDOUALA';
                (e.target as HTMLImageElement).parentNode?.insertBefore(fallback, (e.target as HTMLImageElement).nextSibling);
              }}
            />
          </div>
        </div>

        {/* Totaux - à droite */}
        <div style={{ width: '35%', textAlign: 'right', position: 'relative', zIndex: 1, marginTop: '40px' }}>
          <table style={{ width: '100%', fontSize: '11px' }}>
            <tbody>
              <tr>
                <td style={{ padding: '4px', textAlign: 'right' }}>Total HT :</td>
                <td style={{ padding: '4px', textAlign: 'right', fontWeight: 'bold' }}>{new Intl.NumberFormat('fr-FR').format(data.totalHt)} FCFA</td>
              </tr>
              <tr>
                <td style={{ padding: '4px', textAlign: 'right' }}>Total TVA :</td>
                <td style={{ padding: '4px', textAlign: 'right', fontWeight: 'bold' }}>{new Intl.NumberFormat('fr-FR').format(data.totalTva)} FCFA</td>
              </tr>
              <tr>
                <td style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 'bold', fontSize: '13px', borderTop: '1px solid #000' }}>Total TTC :</td>
                <td style={{ padding: '8px 4px', textAlign: 'right', fontWeight: 'bold', fontSize: '13px', borderTop: '1px solid #000', color: '#C00000' }}>
                  {new Intl.NumberFormat('fr-FR').format(data.totalTtc)} FCFA
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* === TAMPON DE STATUT === */}
        <div style={{
          position: 'absolute',
          top: '50px',
          right: '10px',
          border: `3px solid ${statutBadge.color}`,
          backgroundColor: statutBadge.bgColor,
          color: statutBadge.color,
          padding: '8px 15px',
          fontWeight: 'bold',
          fontSize: '12px',
          borderRadius: '6px',
          transform: 'rotate(5deg)',
          opacity: 0.9,
          zIndex: 10
        }}>
          {statutBadge.text}
        </div>
      </div>
    </div>
  );
});

FactureTemplate.displayName = 'FactureTemplate';