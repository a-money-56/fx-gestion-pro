import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';

// Enregistrement d'une police standard (Helvetica est incluse par défaut)

const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 10,
    fontFamily: 'Helvetica',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    paddingBottom: 15,
    borderBottom: '2px solid #00A8E8',
  },
  logo: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#00A8E8',
  },
  title: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1a1a1a',
    marginBottom: 5,
  },
  subtitle: {
    fontSize: 11,
    color: '#666',
    marginBottom: 20,
  },
  table: {
    display: 'flex',
    width: 'auto',
    borderStyle: 'solid',
    borderWidth: 1,
    borderColor: '#e0e0e0',
    marginBottom: 20,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
    borderBottomStyle: 'solid',
    alignItems: 'center',
    minHeight: 24,
  },
  tableHeader: {
    backgroundColor: '#00A8E8',
    color: 'white',
    fontWeight: 'bold',
  },
  tableCell: {
    padding: 6,
    fontSize: 9,
  },
  colDate: { width: '20%' },
  colCategorie: { width: '25%' },
  colDescription: { width: '35%' },
  colMontant: { width: '20%', textAlign: 'right' },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: 10,
    paddingTop: 10,
    borderTop: '2px solid #00A8E8',
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: 'bold',
    marginRight: 10,
  },
  totalValue: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#E31837',
  },
  footer: {
    position: 'absolute',
    bottom: 30,
    left: 30,
    right: 30,
    textAlign: 'center',
    fontSize: 8,
    color: '#999',
    borderTop: '1px solid #e0e0e0',
    paddingTop: 10,
  },
  summaryBox: {
    backgroundColor: '#f5f5f5',
    padding: 15,
    borderRadius: 5,
    marginBottom: 20,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  summaryLabel: {
    fontSize: 10,
    color: '#666',
  },
  summaryValue: {
    fontSize: 10,
    fontWeight: 'bold',
  },
});

interface Depense {
  id: string;
  categorie: string;
  montant: number;
  dateDepense: string;
  description: string;
}

interface DepensesReportProps {
  depenses: Depense[];
  periode: string;
}

const DepensesReport: React.FC<DepensesReportProps> = ({ depenses, periode }) => {
  const totalDepenses = depenses.reduce((sum, d) => sum + d.montant, 0);
  
  // Grouper par catégorie
  const parCategorie = depenses.reduce((acc, d) => {
    acc[d.categorie] = (acc[d.categorie] || 0) + d.montant;
    return acc;
  }, {} as Record<string, number>);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('fr-FR');
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('fr-FR').format(price) + ' FCFA';
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* En-tête */}
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>f(x) Pôle General</Text>
            <Text style={{ fontSize: 9, color: '#666', marginTop: 3 }}>
              Gestion & Comptabilité
            </Text>
          </View>
          <View style={{ textAlign: 'right' }}>
            <Text style={{ fontSize: 10, color: '#666' }}>
              Rapport généré le
            </Text>
            <Text style={{ fontSize: 10, fontWeight: 'bold' }}>
              {new Date().toLocaleDateString('fr-FR')}
            </Text>
          </View>
        </View>

        {/* Titre */}
        <Text style={styles.title}>Rapport des Dépenses</Text>
        <Text style={styles.subtitle}>Période : {periode}</Text>

        {/* Résumé */}
        <View style={styles.summaryBox}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Nombre de dépenses :</Text>
            <Text style={styles.summaryValue}>{depenses.length}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Total général :</Text>
            <Text style={{ ...styles.summaryValue, color: '#E31837' }}>
              {formatPrice(totalDepenses)}
            </Text>
          </View>
        </View>

        {/* Tableau des dépenses */}
        <View style={styles.table}>
          {/* En-tête du tableau */}
          <View style={[styles.tableRow, styles.tableHeader]}>
            <Text style={[styles.tableCell, styles.colDate]}>Date</Text>
            <Text style={[styles.tableCell, styles.colCategorie]}>Catégorie</Text>
            <Text style={[styles.tableCell, styles.colDescription]}>Description</Text>
            <Text style={[styles.tableCell, styles.colMontant]}>Montant</Text>
          </View>

          {/* Lignes */}
          {depenses.map((depense) => (
            <View key={depense.id} style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.colDate]}>
                {formatDate(depense.dateDepense)}
              </Text>
              <Text style={[styles.tableCell, styles.colCategorie]}>
                {depense.categorie}
              </Text>
              <Text style={[styles.tableCell, styles.colDescription]}>
                {depense.description || '-'}
              </Text>
              <Text style={[styles.tableCell, styles.colMontant]}>
                {formatPrice(depense.montant)}
              </Text>
            </View>
          ))}
        </View>

        {/* Total */}
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>TOTAL :</Text>
          <Text style={styles.totalValue}>{formatPrice(totalDepenses)}</Text>
        </View>

        {/* Pied de page */}
        <View style={styles.footer}>
          <Text>
            Pôle General SARL - Document généré automatiquement par f(x) Gestion & Comptabilité
          </Text>
        </View>
      </Page>
    </Document>
  );
};

export default DepensesReport;