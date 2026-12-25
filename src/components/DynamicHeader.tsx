'use client';

import React from 'react';

interface EntrepriseHeaderData {
  nom: string;
  adresse?: string | null;
  ville?: string | null;
  pays?: string | null;
  email?: string | null;
  telephone?: string | null;
  nui?: string | null;
  rc?: string | null;
  ice?: string | null;
  siteWeb?: string | null;
  ecommerceUrl?: string | null;
  autresSites?: string | null;
  servicesDesc?: string | null;
  logoPath?: string | null;
  headerColor?: string | null;
}

export default function DynamicHeader({ entreprise }: { entreprise: EntrepriseHeaderData }) {
  const color = entreprise.headerColor || '#1e40af';
  
  // Helper pour assombrir la couleur hexadécimale
  const darken = (hex: string, amount: number) => {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.max(0, r - amount);
    g = Math.max(0, g - amount);
    b = Math.max(0, b - amount);
    return `#${r.toString(16).padStart(2,'0')}${g.toString(16).padStart(2,'0')}${b.toString(16).padStart(2,'0')}`;
  };

  const darkColor = darken(color, 20);

  return (
    <div style={{ 
      marginBottom: '100px', // ✅ PLUS D'ESPACE VERS LE BAS
      position: 'relative',
      // Ligne supérieure délimitante
      borderTop: `2px solid ${color}`,
      paddingTop: '8px'
    }}>

      {/* Conteneur Flexbox Principal */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '15px' }}>
        
        {/* COLONNE GAUCHE : Logo ou Placeholder */}
        <div style={{ width: '70px', height: '70px', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {entreprise.logoPath ? (
            <img src={entreprise.logoPath} alt="Logo" style={{ maxWidth: '70px', maxHeight: '70px', objectFit: 'contain' }} />
          ) : (
            <div style={{ 
              width: '60px', height: '60px', 
              backgroundColor: `${color}10`, // Fond très léger de la couleur principale
              borderRadius: '50%', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              fontSize: '10px', 
              fontWeight: 'bold', 
              color: color 
            }}>
              LOGO
            </div>
          )}
        </div>

        {/* COLONNE CENTRALE : Toutes les infos texte groupées */}
        <div style={{ flex: 1, textAlign: 'center', lineHeight: '1.2' }}>
          
          {/* 1. Nom de l'entreprise */}
          <h1 style={{ 
            margin: '0 0 4px 0', 
            fontSize: '18px', 
            fontWeight: 'bold', 
            color: color, 
            textTransform: 'uppercase',
            letterSpacing: '0.5px'
          }}>
            {entreprise.nom}
          </h1>

          {/* 2. Adresse & Contacts Physiques */}
          <div style={{ fontSize: '9px', color: '#4b5563', marginBottom: '3px' }}>
            <span>{entreprise.adresse}{entreprise.ville ? `, ${entreprise.ville}` : ''}{entreprise.pays ? `, ${entreprise.pays}` : ''}</span>
            {(entreprise.telephone || entreprise.email) && (
              <>
                <span style={{ margin: '0 5px' }}>•</span>
                {entreprise.telephone && <span>Tél: {entreprise.telephone}</span>}
                {entreprise.telephone && entreprise.email && <span>, </span>}
                {entreprise.email && <span>Email: {entreprise.email}</span>}
              </>
            )}
          </div>

          {/* 3. Identifiants Légaux (NUI / RC / ICE) */}
          {(entreprise.nui || entreprise.rc || entreprise.ice) && (
            <div style={{ 
              fontSize: '8px', 
              color: '#6b7280', 
              fontWeight: '600',
              marginBottom: '3px',
              backgroundColor: '#f9fafb',
              padding: '2px 6px',
              borderRadius: '4px',
              display: 'inline-block'
            }}>
              {entreprise.nui && <span>NUI: {entreprise.nui}</span>}
              {entreprise.nui && entreprise.rc && <span> • </span>}
              {entreprise.rc && <span>RC: {entreprise.rc}</span>}
              {entreprise.rc && entreprise.ice && <span> • </span>}
              {entreprise.ice && <span>ICE: {entreprise.ice}</span>}
            </div>
          )}

          {/* 4. Présence Digitale & Expertise */}
          <div style={{ fontSize: '8px', color: '#9ca3af', fontStyle: 'italic' }}>
            {(entreprise.siteWeb || entreprise.ecommerceUrl || entreprise.autresSites) && (
              <span>
                {entreprise.siteWeb && <span>Web: {entreprise.siteWeb}</span>}
                {entreprise.siteWeb && entreprise.ecommerceUrl && <span> | </span>}
                {entreprise.ecommerceUrl && <span>E-shop: {entreprise.ecommerceUrl}</span>}
                {entreprise.ecommerceUrl && entreprise.autresSites && <span> | </span>}
                {entreprise.autresSites && <span>Autors: {entreprise.autresSites}</span>}
              </span>
            )}
            
            {entreprise.servicesDesc && (
              <>
                {(entreprise.siteWeb || entreprise.ecommerceUrl || entreprise.autresSites) && <br/>}
                <span style={{ color: '#4b5563', fontWeight: '500' }}>Expertise: {entreprise.servicesDesc}</span>
              </>
            )}
          </div>
        </div>

        {/* COLONNE DROITE : Espace équilibrant (ou QR Code futur) */}
        <div style={{ width: '70px', flexShrink: 0 }} />
      </div>

      {/* Ligne inférieure délimitante */}
      <div style={{ 
        marginTop: '8px', 
        borderBottom: `1px dashed ${darkColor}`, 
        opacity: 0.6 
      }} />
    </div>
  );
}