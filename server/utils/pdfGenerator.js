const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const fs = require('fs');
const path = require('path');

const MASTER_TEMPLATE_PATH = path.join(__dirname, '..', 'assets', 'evanger-certificate-template.png');

const WINDOWS_FONTS = {
  script: 'C:\\Windows\\Fonts\\segoesc.ttf',
  serifBold: 'C:\\Windows\\Fonts\\georgiab.ttf',
  serifItalic: 'C:\\Windows\\Fonts\\georgiai.ttf',
  sansBold: 'C:\\Windows\\Fonts\\calibrib.ttf',
  sans: 'C:\\Windows\\Fonts\\calibri.ttf',
};

function registerFonts(doc) {
  const fonts = {
    script: 'Times-BoldItalic',
    serifBold: 'Times-Bold',
    serifItalic: 'Times-Italic',
    sansBold: 'Helvetica-Bold',
    sans: 'Helvetica',
  };

  for (const [key, fontPath] of Object.entries(WINDOWS_FONTS)) {
    if (fs.existsSync(fontPath)) {
      try {
        doc.registerFont(key, fontPath);
        fonts[key] = key;
      } catch {
        // Keep built-in PDFKit fallback font
      }
    }
  }
  return fonts;
}

function formatEventDate(dateInput) {
  const parsed = dateInput ? new Date(dateInput) : new Date();
  if (Number.isNaN(parsed.getTime())) {
    return new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fitFontSize(doc, fontName, text, startSize, minSize, maxWidth) {
  let size = startSize;
  doc.font(fontName).fontSize(size);
  while (size > minSize && doc.widthOfString(text) > maxWidth) {
    size -= 0.5;
    doc.fontSize(size);
  }
  return size;
}

function drawChevron(doc, cx, cy, direction, scale) {
  const w = 7.5 * scale;
  const h = 10.5 * scale;
  const t = 5.5 * scale;
  const dir = direction === 'left' ? 1 : -1;

  doc.save();
  doc.fillColor('#d8f09c').fillOpacity(0.95);
  doc.moveTo(cx + dir * w, cy - h)
    .lineTo(cx - dir * w * 0.45, cy)
    .lineTo(cx + dir * w, cy + h)
    .lineTo(cx + dir * (w + t), cy + h)
    .lineTo(cx - dir * (w * 0.45 - t), cy)
    .lineTo(cx + dir * (w + t), cy - h)
    .closePath()
    .fill();
  doc.restore();
}

exports.generateCertificate = async (
  userName,
  eventName,
  certificateId,
  templatePath = null,
  teamName = null,
  role = null,
  eventDetails = {}
) => {
  const certsDir = path.join(__dirname, '..', 'public', 'certificates');
  fs.mkdirSync(certsDir, { recursive: true });

  const fileName = `certificate_${certificateId}.pdf`;
  const filePath = path.join(certsDir, fileName);

  const hasCustomTemplate =
    templatePath &&
    templatePath !== 'null' &&
    templatePath !== 'undefined' &&
    fs.existsSync(path.join(__dirname, '..', 'public', templatePath));

  const safeUserName = (userName || 'Participant').trim();
  const safeEventName = (eventName || 'Event').trim();
  const formattedDate = formatEventDate(eventDetails.date);
  const safeVenue = (eventDetails.venue || 'Campus Venue').trim();

  // Pre-generate QR code PNG buffer before opening PDF stream
  let qrBuffer = null;
  if (!hasCustomTemplate) {
    const qrPayload = [
      `EVANGER | ${certificateId}`,
      `${safeUserName} - ${safeEventName}`,
      `${formattedDate} | ${safeVenue}`,
    ].join('\n');

    qrBuffer = await QRCode.toBuffer(qrPayload, {
      type: 'png',
      width: 240,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#0b2113',
        light: '#ffffff',
      },
    });
  }

  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4',
        margin: 0,
      });

      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      if (hasCustomTemplate) {
        const fullTemplatePath = path.join(__dirname, '..', 'public', templatePath);
        doc.image(fullTemplatePath, 0, 0, { width: doc.page.width, height: doc.page.height });

        doc.fontSize(40)
          .font('Helvetica-Bold')
          .fillColor('#000000')
          .text(safeUserName, 0, doc.page.height / 2 - 20, { align: 'center', width: doc.page.width });
      } else if (fs.existsSync(MASTER_TEMPLATE_PATH)) {
        const fonts = registerFonts(doc);
        const sx = doc.page.width / 1024;
        const sy = doc.page.height / 724;
        const X = (px) => px * sx;
        const Y = (py) => py * sy;

        // Draw Evanger master certificate template
        doc.image(MASTER_TEMPLATE_PATH, 0, 0, {
          width: doc.page.width,
          height: doc.page.height,
        });

        // 1. Certificate ID inside top-right pill (px box: x=846..982, y=64..82)
        const certIdWidth = X(132);
        const certIdSize = fitFontSize(doc, fonts.sansBold, certificateId, 8.5, 6.5, certIdWidth);
        doc.font(fonts.sansBold)
          .fontSize(certIdSize)
          .fillColor('#0c2416')
          .text(certificateId, X(848), Y(68.2), {
            width: certIdWidth,
            align: 'center',
            lineBreak: false,
          });

        // 2. Participant Name over brushstroke (px center: x=512, y~288..348)
        const nameMaxWidth = X(540);
        const nameSize = fitFontSize(doc, fonts.script, safeUserName, 36, 20, nameMaxWidth);
        const nameYOffset = nameSize < 30 ? Y(299) : Y(290);
        doc.font(fonts.script)
          .fontSize(nameSize)
          .fillColor('#0b2817')
          .text(safeUserName, X(212), nameYOffset, {
            width: X(600),
            align: 'center',
            lineBreak: false,
          });

        // 3. Event Name with dynamic chevrons (px center: x=512, y~392..424)
        const eventMaxWidth = X(460);
        const eventSize = fitFontSize(doc, fonts.serifBold, safeEventName, 25, 14, eventMaxWidth);
        doc.font(fonts.serifBold).fontSize(eventSize);
        const eventTextWidth = doc.widthOfString(safeEventName);
        const eventY = eventSize < 20 ? Y(398) : Y(393);
        const chevronCenterY = eventY + eventSize * 0.50;
        const centerPtX = X(512);
        const chevronGap = 14;

        drawChevron(doc, centerPtX - eventTextWidth / 2 - chevronGap, chevronCenterY, 'left', sx);
        drawChevron(doc, centerPtX + eventTextWidth / 2 + chevronGap, chevronCenterY, 'right', sx);

        doc.font(fonts.serifBold)
          .fontSize(eventSize)
          .fillColor('#0c2416')
          .text(safeEventName, X(212), eventY, {
            width: X(600),
            align: 'center',
            lineBreak: false,
          });

        // Optional Team / Role note if part of a team
        if (teamName) {
          const teamText = `${role || 'Team Member'} • Team "${teamName}"`;
          doc.font(fonts.serifItalic)
            .fontSize(9.5)
            .fillColor('#2c4a38')
            .text(teamText, X(212), Y(427), {
              width: X(600),
              align: 'center',
              lineBreak: false,
            });
        }

        // 4. Event Date inside pill (px box: x=275..392, y=530.5)
        const dateMaxWidth = X(116);
        const dateSize = fitFontSize(doc, fonts.sansBold, formattedDate, 11, 8, dateMaxWidth);
        doc.font(fonts.sansBold)
          .fontSize(dateSize)
          .fillColor('#0c2416')
          .text(formattedDate, X(275), Y(530.5), {
            width: dateMaxWidth,
            align: 'left',
            lineBreak: false,
          });

        // 5. Venue / Location inside pill (px box: x=478..598, y=530.5)
        const venueMaxWidth = X(124);
        const venueSize = fitFontSize(doc, fonts.sansBold, safeVenue, 11, 7.5, venueMaxWidth);
        doc.font(fonts.sansBold)
          .fontSize(venueSize)
          .fillColor('#0c2416')
          .text(safeVenue, X(478), Y(530.5), {
            width: venueMaxWidth,
            align: 'left',
            lineBreak: false,
          });

        // 6. Verification QR Code (px box: x=66..150, y=565..649)
        if (qrBuffer) {
          const qrBoxX = X(66);
          const qrBoxY = Y(565);
          const qrBoxSize = X(84);
          const pad = 3.5;

          doc.save();
          doc.roundedRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 4)
            .fillAndStroke('#ffffff', '#0b2817');
          doc.restore();

          doc.image(qrBuffer, qrBoxX + pad, qrBoxY + pad, {
            width: qrBoxSize - pad * 2,
            height: qrBoxSize - pad * 2,
          });
        }
      } else {
        // Safety fallback if master template image is missing
        doc.rect(0, 0, doc.page.width, doc.page.height).fill('#FAF9F6');
        doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40)
          .strokeColor('#2C362B')
          .lineWidth(5)
          .stroke();

        doc.fillColor('#2C362B')
          .fontSize(40)
          .font('Helvetica-Bold')
          .text('Certificate of Participation', 0, 120, { align: 'center', width: doc.page.width });

        doc.fontSize(36)
          .text(safeUserName, 0, 240, { align: 'center', width: doc.page.width });

        doc.fontSize(24)
          .text(safeEventName, 0, 320, { align: 'center', width: doc.page.width });

        doc.fontSize(14)
          .font('Helvetica')
          .text(`Date: ${formattedDate} | Venue: ${safeVenue}`, 0, 420, { align: 'center', width: doc.page.width })
          .text(`Certificate ID: ${certificateId}`, 0, 450, { align: 'center', width: doc.page.width });
      }

      doc.end();

      writeStream.on('finish', () => {
        resolve(`/certificates/${fileName}`);
      });
      writeStream.on('error', (err) => {
        reject(err);
      });
    } catch (err) {
      reject(err);
    }
  });
};
