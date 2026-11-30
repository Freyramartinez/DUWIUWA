// controllers/DonacionController.js
const PDFDocument = require('pdfkit');
const Donacion = require('../models/Donacion');

exports.generarTicket = (req, res) => {
  try {
    const { folio, donante, correo, monto, metodo, fecha, referencia } = req.body;

    const esPaynet = (metodo || '').toLowerCase().includes('efectivo') ||
                     (metodo || '').toLowerCase().includes('paynet');

    const doc = new PDFDocument({ margin: 50 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=ticket-${folio}.pdf`);
    doc.pipe(res);

    // Encabezado
    doc.fontSize(22).fillColor('#6a1b9a').text('WOMEN SAFETY', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(14).fillColor('#333333')
       .text(esPaynet ? 'Ficha de pago en efectivo' : '¡Gracias por tu apoyo!', { align: 'center' });
    doc.moveDown(2);

    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1);

    // Datos
    doc.fontSize(12).fillColor('#000000');
    doc.text(`Folio: `, { continued: true }).font('Helvetica-Bold').text(folio);
    doc.font('Helvetica').text(`Donante: `, { continued: true }).font('Helvetica-Bold').text(donante);
    doc.font('Helvetica').text(`Correo: `, { continued: true }).font('Helvetica-Bold').text(correo);
    doc.font('Helvetica').text(`Método: `, { continued: true }).font('Helvetica-Bold').text(metodo);
    doc.font('Helvetica').text(`Fecha: `, { continued: true }).font('Helvetica-Bold').text(fecha);

    // Datos extra solo para Paynet
    if (referencia) {
      doc.font('Helvetica').text(`Vigencia: `, { continued: true }).font('Helvetica-Bold').text('72 horas');
    }

    doc.moveDown(1);
    doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown(1);

    // Referencia destacada (solo Paynet)
    if (referencia) {
      doc.fontSize(11).font('Helvetica').fillColor('#666666')
         .text('Referencia de pago', { align: 'center' });
      doc.moveDown(0.3);
      doc.fontSize(20).font('Courier-Bold').fillColor('#6a1b9a')
         .text(referencia, { align: 'center' });
      doc.moveDown(1.5);
    }

    // Monto
    doc.fontSize(16).font('Helvetica-Bold').fillColor('#000')
       .text(`Total donado: $${monto} MXN`, { align: 'right', color: '#6a1b9a' });

    doc.moveDown(3);

    // Pie
    doc.fontSize(10).font('Helvetica').fillColor('#666666')
       .text(
         esPaynet
           ? 'Este documento no es un comprobante de pago hasta que se realice el cobro en caja.'
           : 'Este es un comprobante de tu donación.',
         { align: 'center' }
       );

    doc.end();
  } catch (error) {
    console.error('Error al generar PDF:', error);
    res.status(500).send('Error al generar el ticket');
  }
};

const METODOS = ['PayPal', 'Tarjeta Crédito/Débito', 'Pago en Efectivo'];

exports.registrar = async (req, res) => {
  try {
    const { folio, donante, correo, monto, metodo, frecuencia, estado } = req.body;
    const montoNum = Number(monto);

    if (!folio || !Number.isFinite(montoNum) || montoNum < 20 || montoNum > 50000 || !METODOS.includes(metodo)) {
      return res.status(400).json({ ok: false, error: 'Datos de donación inválidos' });
    }

    await Donacion.updateOne(
      { folio: String(folio) },
      { $setOnInsert: {
          folio: String(folio),
          donante: String(donante || 'Anónimo').slice(0, 120),
          correo: String(correo || '').slice(0, 160),
          monto: montoNum,
          metodo,
          frecuencia: frecuencia === 'mensual' ? 'mensual' : 'unica',
          estado: estado === 'pendiente' ? 'pendiente' : 'completada',
          fecha: new Date()
      } },
      { upsert: true }
    );
    res.json({ ok: true });
  } catch (error) {
    console.error('Error al registrar donación:', error);
    res.status(500).json({ ok: false, error: 'No se pudo registrar' });
  }
};

exports.historial = async (req, res) => {
  try {
    const donaciones = await Donacion.find().sort({ fecha: -1 }).lean();
    const total = donaciones
      .filter(d => d.estado === 'completada')
      .reduce((suma, d) => suma + d.monto, 0);
    res.render('historial-donaciones', { donaciones, total });
  } catch (error) {
    console.error('Error al cargar historial:', error);
    res.status(500).send('Error al cargar el historial');
  }
};