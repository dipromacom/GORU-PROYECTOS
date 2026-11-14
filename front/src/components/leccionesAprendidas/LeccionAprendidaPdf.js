import React from 'react';
import { Page, Text, View, Document, StyleSheet, Image } from '@react-pdf/renderer';
import moment from 'moment';

const styles = StyleSheet.create({
    page: { padding: 40, fontSize: 9, fontFamily: 'Helvetica', color: '#333' },
    logo: { width: 160, marginBottom: 20, alignSelf: 'center' },
    headerTable: { width: '100%', marginBottom: 20, border: '1pt solid #000' },
    headerTitle: { fontSize: 12, fontWeight: 'bold', textAlign: 'center', padding: 10, backgroundColor: '#f0f0f0', borderBottom: '1pt solid #000' },
    tableRow: { flexDirection: 'row', borderBottom: '0.5pt solid #ccc', minHeight: 20, alignItems: 'center' },
    label: { width: '25%', fontWeight: 'bold', padding: 5, backgroundColor: '#f9f9f9', borderRight: '0.5pt solid #ccc' },
    value: { width: '75%', padding: 5 },
    sectionHeader: { backgroundColor: '#333', color: '#fff', padding: 4, marginTop: 15, fontWeight: 'bold', textAlign: 'center' },
    contentBox: { border: '0.5pt solid #ccc', padding: 10, minHeight: 60, marginTop: 2 },
    footer: { marginTop: 40, flexDirection: 'row', justifyContent: 'space-between' },
    signature: { borderTop: '1pt solid #000', width: '40%', textAlign: 'center', paddingTop: 5 },
});

const clean = (val) => {
    if (val === null || val === undefined) return '';
    return String(val);
};

const LeccionAprendidaPdf = ({ leccion, proyecto }) => {
    // Documento vacío pero válido para no romper el stream si falta la data.
    if (!leccion) return <Document><Page size="A4"><Text>Cargando...</Text></Page></Document>;

    const fecha = leccion.fecha ? moment(leccion.fecha).format('DD/MM/YYYY') : '';

    return (
        <Document>
            <Page size="A4" style={styles.page}>
                <Image src="/img/goru-logo.jpg" style={styles.logo} />
                <View style={styles.headerTable}>
                    <Text style={styles.headerTitle}>FORMATO LECCIÓN APRENDIDA</Text>
                    <View style={styles.tableRow}>
                        <Text style={styles.label}>Proyecto:</Text>
                        <Text style={styles.value}>{clean(proyecto?.nombre)}</Text>
                    </View>
                    <View style={styles.tableRow}>
                        <Text style={styles.label}>Fecha:</Text>
                        <Text style={{ width: '25%', padding: 5, borderRight: '0.5pt solid #ccc' }}>{clean(fecha)}</Text>
                        <Text style={{ width: '25%', fontWeight: 'bold', padding: 5, backgroundColor: '#f9f9f9', borderRight: '0.5pt solid #ccc' }}>Tipo:</Text>
                        <Text style={{ width: '25%', padding: 5 }}>{clean(leccion.tipoLabel || leccion.tipo)}</Text>
                    </View>
                    <View style={styles.tableRow}>
                        <Text style={styles.label}>Categoría:</Text>
                        <Text style={styles.value}>{clean(leccion.categoria)}</Text>
                    </View>
                    <View style={styles.tableRow}>
                        <Text style={styles.label}>Autor:</Text>
                        <Text style={styles.value}>{clean(leccion.autorNombre) || 'No especificado'}</Text>
                    </View>
                </View>

                <Text style={styles.sectionHeader}>LECCIÓN APRENDIDA</Text>
                <View style={styles.tableRow}>
                    <Text style={styles.label}>Título:</Text>
                    <Text style={styles.value}>{clean(leccion.titulo) || '(Sin título)'}</Text>
                </View>

                <Text style={{ fontWeight: 'bold', marginTop: 10 }}>Descripción:</Text>
                <View style={styles.contentBox}>
                    <Text>{clean(leccion.descripcion) || 'Sin descripción.'}</Text>
                </View>

                <View style={styles.footer}>
                    <View style={styles.signature}>
                        <Text>Elaborado por:</Text>
                        <Text style={{ fontWeight: 'bold' }}>{clean(leccion.autorNombre) || '________________'}</Text>
                    </View>
                    <View style={styles.signature}>
                        <Text>Revisado por:</Text>
                        <Text style={{ fontWeight: 'bold' }}>________________</Text>
                    </View>
                </View>
            </Page>
        </Document>
    );
};

export default LeccionAprendidaPdf;
