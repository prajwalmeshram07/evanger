const PDFDocument = require('pdfkit');
const fs = require('fs');
const path = require('path');

exports.generateCertificate = (userName, eventName, certificateId, templatePath = null, teamName = null, role = null) => {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({
        layout: 'landscape',
        size: 'A4',
      });

      const fileName = `certificate_${certificateId}.pdf`;
      const filePath = path.join(__dirname, '..', 'public', 'certificates', fileName);
      
      const writeStream = fs.createWriteStream(filePath);
      doc.pipe(writeStream);

      if (templatePath) {
        // Use custom template
        const fullTemplatePath = path.join(__dirname, '..', 'public', templatePath);
        if (fs.existsSync(fullTemplatePath)) {
          doc.image(fullTemplatePath, 0, 0, { width: doc.page.width, height: doc.page.height });
          
          // Print only the name in the center
          doc.fontSize(40)
             .font('Helvetica-Bold')
             .fillColor('#000000') // Default to black for template
             .text(userName, { align: 'center' }, doc.page.height / 2 - 20);
        } else {
          throw new Error('Template file not found');
        }
      } else {
        // Fallback Default Certificate Design
        doc.rect(0, 0, doc.page.width, doc.page.height).fill('#FAF9F6');
        
        doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40)
           .strokeColor('#2C362B')
           .lineWidth(5)
           .stroke();

        doc.fillColor('#2C362B')
           .fontSize(40)
           .font('Helvetica-Bold')
           .text('Certificate of Attendance', { align: 'center' }, 120);

        doc.fontSize(18)
           .font('Helvetica')
           .text('This is to certify that', { align: 'center' }, 200);

        doc.fontSize(36)
           .font('Helvetica-Bold')
           .fillColor('#8A9A86')
           .text(userName, { align: 'center' }, 240);

        doc.fontSize(18)
           .font('Helvetica')
           .fillColor('#2C362B')
           .text('has successfully attended', { align: 'center' }, 300);

        doc.fontSize(24)
           .font('Helvetica-Bold')
           .text(eventName, { align: 'center' }, 340);

        if (teamName) {
          doc.fontSize(16)
             .font('Helvetica-Oblique')
             .fillColor('#2C362B')
             .text(`as ${role || 'Team Member'} of Team "${teamName}"`, { align: 'center' }, 380);
        }

        const dateStr = new Date().toLocaleDateString();
        doc.fontSize(14)
           .font('Helvetica')
           .text(`Date: ${dateStr}`, 100, 450);

        doc.text(`Certificate ID: ${certificateId}`, 100, 480);

        doc.text('_______________________', doc.page.width - 300, 450, { align: 'center' });
        doc.text('Event Organizer', doc.page.width - 300, 480, { align: 'center' });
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
