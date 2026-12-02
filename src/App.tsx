const buildFileOnlyNote = (filename: string) =>
    `Attached file ready to send: ${filename}`;

  const handleShareWhatsApp = async (subset: EquipmentEntry[], recipient?: string) => {
    if (subset.length === 0) {
      showToast('No records available to share');
      return;
    }
    const filename = exportEntriesToExcel(subset);
    const resolvedRecipient = (recipient ?? waRecipient).trim();
    const note = buildFileOnlyNote(filename);
    showToast(`Downloading ${filename} first...`);

    window.setTimeout(() => {
      const digits = resolvedRecipient.replace(/[^\d]/g, '');
      const waUrl = digits
        ? `https://wa.me/${digits}?text=${encodeURIComponent(note)}`
        : `https://wa.me/?text=${encodeURIComponent(note)}`;
      triggerExternalLink(waUrl);
      recordActivity(
        'share',
        'Excel Downloaded for WhatsApp Attachment',
        resolvedRecipient
          ? `Downloaded ${filename} to attach for ${resolvedRecipient}`
          : `Downloaded ${filename} to attach`,
        subset.length === 1 ? subset[0].workOrderNumber : undefined
      );
      showToast(`File downloaded — attach ${filename} in WhatsApp`);
    }, 600);
  };

  const handleShareEmail = async (subset: EquipmentEntry[], recipientEmail?: string) => {
    if (subset.length === 0) {
      showToast('No records available to share');
      return;
    }
    const filename = exportEntriesToPdf(subset);
    const resolvedEmail = (recipientEmail ?? emailRecipient).trim();
    const note = buildFileOnlyNote(filename);
    showToast(`Downloading ${filename} first...`);

    window.setTimeout(() => {
      const subject = `Attached Report: ${filename}`;
      const mailtoUrl = `mailto:${encodeURIComponent(
        resolvedEmail
      )}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(note)}`;
      triggerExternalLink(mailtoUrl);
      recordActivity(
        'share',
        'PDF Downloaded for Email Attachment',
        resolvedEmail
          ? `Downloaded ${filename} to attach for ${resolvedEmail}`
          : `Downloaded ${filename} to attach`,
        subset.length === 1 ? subset[0].workOrderNumber : undefined
      );
      showToast(`File downloaded — attach ${filename} in Email`);
    }, 600);
  };
