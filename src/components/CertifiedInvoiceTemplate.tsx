'use client';

import React, { forwardRef } from 'react';
import DynamicHeader from './DynamicHeader';

interface SignatureData {
  nomEmploye: string;
  poste: string;
  signatureImageBase64?: string;
  dateSignature?: string;
}

interface EntrepriseData {
  nom: string;
  adresse?: string | null;
  ville?: string | null;
  pays?: string | null;
  email?: string | null;
  telephone?: string | null;
  nui?: string | null;
  rc?: string | null;
  ice?: string | null; // ✅ Ajouté
  siteWeb?: string | null;       // ✅ Ajouté
  ecommerceUrl?: string | null;  // ✅ Ajouté
  autresSites?: string | null;   // ✅ Ajouté
  servicesDesc?: string | null;  // ✅ Ajouté
  logoPath?: string | null;
  headerImagePath?: string | null;
  headerColor?: string | null;
  cachetPath?: string | null;
}

interface CertifiedInvoiceData {
  numero: string;
  typeDocument?: 'FACTURE' | 'PROFORMA' | 'BON_COMMANDE' | 'DEVIS' | 'COTATION';
  dateFacture: string;
  dateEcheance: string | null;
  clientNom: string;
  clientAdresse?: string;
  lignes: any[];
  totalHt: number;
  totalTva: number;
  totalTtc: number;
  statutPaiement: string;
  qrCodeDataUrl: string;
  signatures?: SignatureData[];
  cachetImageBase64?: string;
  entreprise?: EntrepriseData;
}

export const CertifiedInvoiceTemplate = forwardRef<HTMLDivElement, { data: CertifiedInvoiceData }>(
  ({ data }, ref) => {
    const formatDate = (d: string | null | undefined) =>
      d ? new Date(d).toLocaleDateString('fr-FR') : '...';

    // Récupérer les données entreprise ou utiliser des valeurs par défaut sûres
    const entreprise: EntrepriseData = data.entreprise || {
      nom: "Entreprise Non Définie",
      adresse: '',
      ville: '',
      pays: '',
      email: '',
      telephone: '',
      nui: '',
      rc: '',
      ice: '',
      siteWeb: '',
      ecommerceUrl: '',
      autresSites: '',
      servicesDesc: '',
      logoPath: null,
      headerImagePath: null,
      headerColor: '#1e40af',
      cachetPath: null,
    };

    const docLabel = data.typeDocument || 'FACTURE';
    
    // Couleurs dynamiques basées sur l'entreprise
    const tableColor = entreprise.headerColor || '#C00000';
    const titleColor = entreprise.headerColor || '#000000';

    // Logique Tampon Payé
    const isPaid = data.statutPaiement === 'reglee';
    
    // Logique Cachet
    const showCachet = !!data.cachetImageBase64;

    const cellBase: React.CSSProperties = {
      padding: '8px',
      border: '1px solid #000',
      wordBreak: 'break-word',
      whiteSpace: 'normal',
    };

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
          color: '#000',
        }}
      >
        {/* === QR CODE PETIT, EN HAUT, CENTRÉ === */}
        <div style={{ textAlign: 'center', marginBottom: '10px' }}>
          {data.qrCodeDataUrl ? (
            <>
              <img
                src={data.qrCodeDataUrl}
                alt="QR Code de vérification"
                style={{
                  width: '45px',
                  height: '45px',
                  display: 'block',
                  margin: '0 auto',
                }}
              />
              <p
                style={{
                  margin: '4px 0 0 0',
                  fontSize: '7px',
                  color: '#666',
                  fontWeight: 'bold',
                  letterSpacing: '0.5px',
                }}
              >
                DOCUMENT CERTIFIÉ
              </p>
            </>
          ) : null}
        </div>

        {/* === EN-TÊTE DYNAMIQUE === */}
        {entreprise.headerImagePath ? (
          <div style={{ marginBottom: '15px' }}>
            <img
              src={entreprise.headerImagePath}
              alt="Entête entreprise"
              style={{
                width: '100%',
                maxHeight: '90px',
                objectFit: 'contain',
                display: 'block',
              }}
            />
          </div>
        ) : (
          <DynamicHeader
            entreprise={{
              nom: entreprise.nom,
              adresse: entreprise.adresse,
              ville: entreprise.ville,
              pays: entreprise.pays,
              email: entreprise.email,
              telephone: entreprise.telephone,
              nui: entreprise.nui,
              rc: entreprise.rc,
              ice: entreprise.ice,       // ✅ Passé
              siteWeb: entreprise.siteWeb,       // ✅ Passé
              ecommerceUrl: entreprise.ecommerceUrl, // ✅ Passé
              autresSites: entreprise.autresSites,   // ✅ Passé
              servicesDesc: entreprise.servicesDesc, // ✅ Passé
              logoPath: entreprise.logoPath,
              headerColor: entreprise.headerColor,
            }}
          />
        )}

        {/* === BLOCS D'INFORMATION (Date / Client) === */}
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            marginBottom: '10px', // Réduit car on ajoute la section digitale juste après
            fontSize: '10px',
            tableLayout: 'fixed',
          }}
        >
          <tbody>
            <tr>
              <td
                style={{
                  width: '50%',
                  backgroundColor: '#F2F2F2',
                  padding: '12px',
                  border: '1px solid #ccc',
                  verticalAlign: 'top',
                }}
              >
                <p style={{ margin: '7px 0', textAlign: 'right' }}>
                  <strong>Date d'émission</strong> : {formatDate(data.dateFacture)}
                </p>
                <p
                  style={{
                    margin: '7px 0',
                    textAlign: 'right',
                    wordBreak: 'break-word',
                  }}
                >
                  <strong>Émis par</strong> : {entreprise.nom}
                </p>
                <p style={{ margin: '7px 0', textAlign: 'right' }}>
                  <strong>Délai de livraison</strong> : À la réception de la commande
                </p>
                <p style={{ margin: '7px 0', textAlign: 'right' }}>
                  <strong>Mode de livraison</strong> : Physique
                </p>
              </td>

              <td
                style={{
                  width: '50%',
                  padding: '12px',
                  verticalAlign: 'top',
                }}
              >
                <p
                  style={{
                    margin: '0 0 10px 0',
                    fontSize: '12px',
                    textDecoration: 'underline',
                  }}
                >
                  <strong>Destinataire / client</strong>
                </p>
                <p
                  style={{
                    margin: '7px 0',
                    wordBreak: 'break-word',
                  }}
                >
                  <strong>Nom :</strong> {data.clientNom}
                </p>
                <p
                  style={{
                    margin: '7px 0',
                    wordBreak: 'break-word',
                  }}
                >
                  <strong>Adresse :</strong> {data.clientAdresse || 'Adresse du client'}
                </p>
              </td>
            </tr>
          </tbody>
        </table>

        {/* === TITRE DU DOCUMENT (UNIQUEMENT ICI, PAS DE DOUBLON) === */}
        <h2
          style={{
            textAlign: 'center',
            fontSize: '18px',
            fontWeight: 'bold',
            margin: '16px 0 8px 0',
            color: titleColor,
          }}
        >
          {docLabel} n°{data.numero}
        </h2>

        {/* === BADGE DE STATUT (Seulement si Réglée) === */}
        {isPaid && (
          <div style={{ textAlign: 'center', marginBottom: '12px' }}>
            <span
              style={{
                display: 'inline-block',
                border: `2px solid #16A34A`, 
                backgroundColor: 'rgba(22, 163, 74, 0.1)',
                color: '#16A34A',
                padding: '4px 10px',
                fontWeight: 'bold',
                fontSize: '10px',
                borderRadius: '4px',
              }}
            >
              RÉGLÉE
            </span>
          </div>
        )}

        {/* === TABLEAU DES LIGNES (100% DYNAMIQUE) === */}
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            border: '1px solid #000',
            marginBottom: '20px',
            tableLayout: 'fixed',
          }}
        >
          <thead>
            <tr style={{ backgroundColor: tableColor, color: '#ffffff' }}>
              <th style={{ ...cellBase, textAlign: 'center' }}>
                Désignation des produits ou prestations
              </th>
              <th style={{ ...cellBase, textAlign: 'center', width: '60px' }}>
                Quantité
              </th>
              <th style={{ ...cellBase, textAlign: 'center', width: '60px' }}>
                Unité
              </th>
              <th style={{ ...cellBase, textAlign: 'center', width: '100px' }}>
                Prix unitaire HT
                <br />
                (en FCFA)
              </th>
              <th style={{ ...cellBase, textAlign: 'center', width: '100px' }}>
                Avance 1
                <br />
                (en FCFA)
              </th>
            </tr>
          </thead>

          <tbody>
            {data.lignes.map((ligne, index) => (
              <tr key={index}>
                <td style={cellBase}>{ligne.designation}</td>
                <td style={{ ...cellBase, textAlign: 'center' }}>{ligne.quantite}</td>
                <td style={{ ...cellBase, textAlign: 'center' }}>
                  {ligne.unite || 'unité'}
                </td>
                <td style={{ ...cellBase, textAlign: 'right' }}>
                  {new Intl.NumberFormat('fr-FR').format(ligne.prixUnitaire)}
                </td>
                <td style={{ ...cellBase, textAlign: 'right' }}>
                  {new Intl.NumberFormat('fr-FR').format(ligne.totalLigne ?? ligne.total)}
                </td>
              </tr>
            ))}

            <tr>
              <td
                colSpan={4}
                style={{
                  ...cellBase,
                  textAlign: 'right',
                  fontWeight: 'bold',
                }}
              >
                TOTAL
              </td>
              <td
                style={{
                  ...cellBase,
                  textAlign: 'right',
                  fontWeight: 'bold',
                }}
              >
                {new Intl.NumberFormat('fr-FR').format(data.totalHt)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* === PIED DE PAGE : SIGNATURES + CACHET + TOTAUX === */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: '18px',
            fontSize: '11px',
            position: 'relative',
          }}
        >
          {/* Colonne gauche : signatures et cachet */}
          <div style={{ width: '60%' }}>
            <p style={{ margin: '0 0 8px 0', fontWeight: 'bold' }}>
              Signature & Cachet :
            </p>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '12px',
                alignItems: 'flex-start',
              }}
            >
              {data.signatures && data.signatures.length > 0 ? (
                data.signatures.map((sig, index) => (
                  <div key={index} style={{ textAlign: 'center', width: '110px' }}>
                    {/* ✅ Ligne "Étape X" supprimée pour un rendu plus propre */}
                    <div style={{ width: '110px', height: '65px', border: '1px solid #ccc', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fafafa', marginBottom: '4px' }}>
                      {sig.signatureImageBase64 ? (
                        <img src={sig.signatureImageBase64} alt={`Signature ${sig.nomEmploye}`} style={{ maxWidth: '95%', maxHeight: '90%' }} />
                      ) : (
                        <span style={{ fontSize: '8px', color: '#999' }}>En attente</span>
                      )}
                    </div>
                    <p style={{ margin: '0', fontSize: '9px', fontWeight: 'bold', wordBreak: 'break-word', color: '#333' }}>
                      {sig.nomEmploye}
                    </p>
                    <p style={{ margin: '2px 0 0 0', fontSize: '8px', color: '#666', wordBreak: 'break-word', fontStyle: 'italic' }}>
                      {sig.poste}
                    </p>
                  </div>
                ))
              ) : (
                <div style={{ textAlign: 'center', width: '110px' }}>
                  <div style={{ width: '110px', height: '65px', border: '1px solid #ccc', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fafafa' }}>
                    <span style={{ fontSize: '8px', color: '#999' }}>Signature</span>
                  </div>
                </div>
              )}
                            {/* ✅ CACHET : Affiché SEULEMENT si l'image est fournie */}
              {showCachet && (
                <div style={{ textAlign: 'center', width: '110px', marginLeft: '8px' }}>
                  <div
                    style={{
                      fontSize: '8px',
                      color: tableColor,
                      fontWeight: 'bold',
                      marginBottom: '3px',
                    }}
                  >
                    Cachet officiel
                  </div>
                  <img
                    src={data.cachetImageBase64}
                    alt="Cachet numérique"
                    style={{
                      width: '100px',
                      height: '100px',
                      objectFit: 'contain',
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Colonne droite : totaux */}
          <div style={{ width: '35%', textAlign: 'right', marginTop: '30px' }}>
            <table
              style={{
                width: '100%',
                fontSize: '11px',
                borderCollapse: 'collapse',
              }}
            >
              <tbody>
                <tr>
                  <td style={{ padding: '4px', textAlign: 'right' }}>Avance 1 :</td>
                  <td
                    style={{
                      padding: '4px',
                      textAlign: 'right',
                      fontWeight: 'bold',
                    }}
                  >
                    {new Intl.NumberFormat('fr-FR').format(data.totalHt)} FCFA
                  </td>
                </tr>

                <tr>
                  <td style={{ padding: '4px', textAlign: 'right' }}>Avance 2 :</td>
                  <td
                    style={{
                      padding: '4px',
                      textAlign: 'right',
                      fontWeight: 'bold',
                    }}
                  >
                    {new Intl.NumberFormat('fr-FR').format(data.totalTva)} FCFA
                  </td>
                </tr>

                <tr>
                  <td
                    style={{
                      padding: '8px 4px',
                      textAlign: 'right',
                      fontWeight: 'bold',
                      fontSize: '13px',
                      borderTop: '1px solid #000',
                    }}
                  >
                    Total TTC :
                  </td>
                  <td
                    style={{
                      padding: '8px 4px',
                      textAlign: 'right',
                      fontWeight: 'bold',
                      fontSize: '13px',
                      borderTop: '1px solid #000',
                      color: tableColor,
                    }}
                  >
                    {new Intl.NumberFormat('fr-FR').format(data.totalTtc)} FCFA
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }
);

CertifiedInvoiceTemplate.displayName = 'CertifiedInvoiceTemplate';