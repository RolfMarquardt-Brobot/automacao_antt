const nodemailer = require('nodemailer');
const db = require('./database');

function getTransporter() {
    const config = db.getAllConfig();

    if (!config.smtp_host || !config.smtp_user || !config.smtp_pass) {
        return null;
    }

    return nodemailer.createTransport({
        host: config.smtp_host,
        port: parseInt(config.smtp_port) || 587,
        secure: parseInt(config.smtp_port) === 465,
        auth: {
            user: config.smtp_user,
            pass: config.smtp_pass,
        },
    });
}

async function sendChangesEmail(mudancas) {
    const transporter = getTransporter();
    if (!transporter) {
        console.log('[Mailer] SMTP não configurado, pulando envio de e-mail.');
        return { sent: false, reason: 'SMTP não configurado' };
    }

    const emails = db.getActiveEmails();
    if (emails.length === 0) {
        console.log('[Mailer] Nenhum e-mail inscrito, pulando envio.');
        return { sent: false, reason: 'Nenhum e-mail inscrito' };
    }

    const config = db.getAllConfig();
    const now = new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' });

    const changesHtml = mudancas.map(m => `
    <tr>
      <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; font-weight: 600;">${m.descricao_orgao}</td>
      <td style="padding: 10px; border-bottom: 1px solid #e2e8f0;">${formatCampo(m.campo_alterado)}</td>
      <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; color: #e53e3e;">${m.valor_anterior || '—'}</td>
      <td style="padding: 10px; border-bottom: 1px solid #e2e8f0; color: #38a169; font-weight: 600;">${m.valor_novo || '—'}</td>
    </tr>
  `).join('');

    const html = `
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 700px; margin: 0 auto;">
      <div style="background: linear-gradient(135deg, #1a365d 0%, #2b6cb0 100%); padding: 30px; border-radius: 12px 12px 0 0;">
        <h1 style="color: white; margin: 0; font-size: 22px;">🔔 Monitor SNE — Alterações Detectadas</h1>
        <p style="color: #bee3f8; margin: 8px 0 0 0; font-size: 14px;">${now}</p>
      </div>
      <div style="background: #ffffff; padding: 24px; border: 1px solid #e2e8f0;">
        <p style="color: #4a5568; font-size: 15px; margin-top: 0;">
          Foram detectadas <strong>${mudancas.length}</strong> alteração(ões) na adesão ao SNE:
        </p>
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <thead>
            <tr style="background: #f7fafc;">
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #e2e8f0;">Órgão</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #e2e8f0;">Campo</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #e2e8f0;">Anterior</th>
              <th style="padding: 10px; text-align: left; border-bottom: 2px solid #e2e8f0;">Novo</th>
            </tr>
          </thead>
          <tbody>
            ${changesHtml}
          </tbody>
        </table>
      </div>
      <div style="background: #f7fafc; padding: 16px; border-radius: 0 0 12px 12px; border: 1px solid #e2e8f0; border-top: none; text-align: center;">
        <p style="color: #a0aec0; font-size: 12px; margin: 0;">Monitor SNE — Sistema de Monitoramento de Adesão ao SNE</p>
      </div>
    </div>
  `;

    const recipients = emails.map(e => e.email).join(', ');

    try {
        await transporter.sendMail({
            from: config.smtp_from || config.smtp_user,
            to: recipients,
            subject: `🔔 Monitor SNE — ${mudancas.length} alteração(ões) detectada(s)`,
            html,
        });
        console.log(`[Mailer] E-mail enviado para: ${recipients}`);
        return { sent: true, recipients };
    } catch (error) {
        console.error('[Mailer] Erro ao enviar e-mail:', error.message);
        return { sent: false, reason: error.message };
    }
}

async function sendTestEmail(to) {
    const transporter = getTransporter();
    if (!transporter) {
        throw new Error('SMTP não configurado');
    }

    const config = db.getAllConfig();

    await transporter.sendMail({
        from: config.smtp_from || config.smtp_user,
        to,
        subject: '✅ Monitor SNE — E-mail de Teste',
        html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 500px; margin: 0 auto; padding: 30px; background: #f7fafc; border-radius: 12px;">
        <h2 style="color: #2b6cb0;">✅ E-mail de Teste</h2>
        <p style="color: #4a5568;">Este é um e-mail de teste do <strong>Monitor SNE</strong>.</p>
        <p style="color: #4a5568;">Se você está recebendo esta mensagem, o SMTP está configurado corretamente!</p>
        <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
        <p style="color: #a0aec0; font-size: 12px;">Monitor SNE — Sistema de Monitoramento de Adesão ao SNE</p>
      </div>
    `,
    });
}

function formatCampo(campo) {
    const map = {
        status_adesao: 'Status da Adesão',
        data_adesao: 'Data da Adesão',
        descricao: 'Descrição',
        grupo: 'Grupo',
        novo_orgao: 'Novo Órgão',
        orgao_removido: 'Órgão Removido',
    };
    return map[campo] || campo;
}

module.exports = { sendChangesEmail, sendTestEmail };
