// controllers/DonacionController.js
const PDFDocument = require('pdfkit');
const Donacion = require('../models/Donacion');

exports.generarTicket = (req, res) => {
  try {
    const { folio, donante, correo, monto, metodo, fecha, referencia } = req.body;
    const path = require('path'); // Lo requerimos aquí para la ruta del logo

    const esPaynet = (metodo || '').toLowerCase().includes('efectivo') ||
                     (metodo || '').toLowerCase().includes('paynet');

    // Creamos el documento con un margen superior más amplio para el logo
    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=ticket-${folio}.pdf`);
    doc.pipe(res);

    // ==========================================
    // 1. DISEÑO DEL ENCABEZADO (Fondo Morado)
    // ==========================================
    // Pintamos un rectángulo morado en la parte superior
    doc.rect(0, 0, doc.page.width, 100).fill('#6a1b9a');

    // Insertamos el logo (ajusta la ruta si lo guardaste en /img/logo.png)
    // Nota: Si tu logo es muy grande, ajusta el width: 150 a un número menor.
    try {
      const logoPath = path.join(__dirname, '../public/img/logo.png'); 
      doc.image(logoPath, 40, 25, { width: 120 });
    } catch (err) {
      console.log('No se encontró el logo, continuando sin él...');
      doc.fillColor('#ffffff').fontSize(20).text('WOMEN SAFETY', 40, 40);
    }

    // Título del ticket a la derecha del encabezado
    doc.fillColor('#ffffff')
       .fontSize(18)
       .font('Helvetica-Bold')
       .text(esPaynet ? 'Ficha de Pago' : 'Comprobante de Donación', 350, 35, { align: 'right', width: 200 });

    // ==========================================
    // 2. DATOS DEL RECIBO
    // ==========================================
    let y = 130; // Empezamos a escribir debajo del encabezado morado
    doc.fillColor('#000000').fontSize(11).font('Helvetica');

    // Función auxiliar para dibujar filas (Etiqueta a la izquierda, valor a la derecha)
    const drawRow = (label, value, yPos, isHighlight = false) => {
      doc.font('Helvetica').fillColor('#666666').text(label, 50, yPos);
      doc.font('Helvetica-Bold').fillColor(isHighlight ? '#6a1b9a' : '#000000')
         .text(value, 200, yPos, { width: 350, align: 'right' });
      return yPos + 25; // Retorna la nueva altura para la siguiente fila
    };

    y = drawRow('Folio:', folio, y);
    y = drawRow('Donante:', donante, y);
    y = drawRow('Correo:', correo, y);
    y = drawRow('Método:', metodo, y);
    y = drawRow('Fecha:', fecha, y);

    if (referencia) {
      y = drawRow('Vigencia:', '72 horas', y);
    }

    // Línea divisoria
    doc.moveTo(50, y).lineTo(550, y).lineWidth(1).strokeColor('#efdbe6').stroke();
    y += 20;

    // ==========================================
    // 3. SECCIÓN DE REFERENCIA (Solo Paynet)
    // ==========================================
    if (referencia) {
      // Recuadro grisáceo/morado claro de fondo
      doc.rect(50, y, 500, 70).fill('#f8e8f1');
      
      doc.fillColor('#6a1b9a').fontSize(10).font('Helvetica')
         .text('REFERENCIA DE PAGO EN EFECTIVO', 50, y + 15, { align: 'center', width: 500 });
         
      doc.fillColor('#6a1b9a').fontSize(22).font('Courier-Bold')
         .text(referencia, 50, y + 35, { align: 'center', width: 500 });
         
      y += 90;
    }

    // ==========================================
    // 4. TOTAL A PAGAR
    // ==========================================
    // Recuadro para el monto total
    doc.rect(300, y, 250, 40).fill('#f4f4f4');
    doc.fillColor('#333333').fontSize(12).font('Helvetica')
       .text('Total donado:', 310, y + 14);
    doc.fillColor('#6a1b9a').fontSize(18).font('Helvetica-Bold')
       .text(`$${monto} MXN`, 300, y + 10, { align: 'right', width: 230 });

    // ==========================================
    // 5. PIE DE PÁGINA (Disclaimer)
    // ==========================================
    const footerY = doc.page.height - 100;
    doc.moveTo(50, footerY).lineTo(550, footerY).lineWidth(1).strokeColor('#efdbe6').stroke();
    
    doc.fillColor('#999999').fontSize(9).font('Helvetica')
       .text(
         esPaynet
           ? 'Este documento no es un comprobante de pago hasta que se realice el cobro en caja.\nPresenta esta ficha en cualquier tienda afiliada.'
           : 'Este es un comprobante oficial de tu donación.\nGracias por impulsar WOMEN SAFETY y ayudar a proteger a más mujeres.',
         50, 
         footerY + 15, 
         { align: 'center', width: 500 }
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