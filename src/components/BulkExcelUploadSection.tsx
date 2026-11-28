import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  AlertTriangle,
} from 'lucide-react';
import { partnerApi } from '../lib/api';
import type { FastenerDetails } from '../lib/types';

interface BulkExcelUploadSectionProps {
  businessId: string;
  onUploaded: () => void;
}

type ParsedRow = FastenerDetails & { notes: string; rowNumber: number };

const VALID_UOMS = new Set(['kg', 'tonne', 'piece', 'metre']);

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function getField(row: Record<string, unknown>, aliases: string[]): string {
  for (const [k, v] of Object.entries(row)) {
    const norm = normalizeHeader(k);
    if (aliases.some((a) => norm === a || norm.startsWith(a))) {
      return String(v ?? '').trim();
    }
  }
  return '';
}

export function BulkExcelUploadSection({
  businessId,
  onUploaded,
}: BulkExcelUploadSectionProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [validRows, setValidRows] = useState<ParsedRow[]>([]);
  const [rowErrors, setRowErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [resultMsg, setResultMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  function handleDownloadFormat() {
    const headers = [
      'Item Name',
      'Thread (FT/HT)',
      'Size',
      'Material',
      'Grade',
      'Stamp',
      'Finish',
      'Standard',
      'Quantity',
      'UOM (kg/tonne/piece/metre)',
      'Rate (INR)',
      'Notes',
    ];
    const sampleRows = [
      [
        'Hex Head Bolt',
        'FT',
        'M12 x 50 mm',
        'Carbon Steel',
        '8.8',
        'FTI',
        'Zinc Plated',
        'DIN 933',
        1500,
        'kg',
        92.5,
        'Packed in 25kg bags',
      ],
      [
        'Hex Nut',
        'FT',
        'M16',
        'Carbon Steel',
        '8',
        'Standard',
        'Hot Dip Galvanized',
        'DIN 934',
        800,
        'kg',
        88,
        'Ready stock',
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    ws['!cols'] = [
      { wch: 20 },
      { wch: 15 },
      { wch: 16 },
      { wch: 16 },
      { wch: 10 },
      { wch: 14 },
      { wch: 18 },
      { wch: 16 },
      { wch: 12 },
      { wch: 24 },
      { wch: 12 },
      { wch: 26 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Fastener Stock');
    XLSX.writeFile(wb, 'FTI-Fastener-Stock-Template.xlsx');
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    setValidRows([]);
    setRowErrors([]);
    setResultMsg('');
    setErrorMsg('');

    try {
      const buffer = await file.arrayBuffer();
      const wb = XLSX.read(buffer, { type: 'array' });
      const firstSheet = wb.SheetNames[0];
      if (!firstSheet) throw new Error('The uploaded Excel file has no sheets.');
      const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(
        wb.Sheets[firstSheet],
        { defval: '' },
      );
      if (rawRows.length === 0) {
        throw new Error('The Excel sheet is empty. Add at least one fastener row.');
      }

      const parsed: ParsedRow[] = [];
      const errors: string[] = [];

      rawRows.forEach((raw, idx) => {
        const rowNumber = idx + 2;
        const item_name = getField(raw, ['itemname', 'fastenername', 'item', 'materialname']);
        const threadRaw = getField(raw, ['threadftht', 'thread']).toUpperCase();
        const thread: 'FT' | 'HT' = threadRaw === 'HT' ? 'HT' : 'FT';
        const size = getField(raw, ['size', 'dimension']);
        const material = getField(raw, ['material']) || 'Carbon Steel';
        const grade = getField(raw, ['grade']);
        const stamp = getField(raw, ['stamp', 'headstamp', 'brand']) || 'Standard';
        const finish = getField(raw, ['finish', 'surfacefinish', 'coating']);
        const standard = getField(raw, ['standard', 'din', 'is']);
        const quantity = getField(raw, ['quantity', 'qty', 'availablequantity']);
        const uomRaw = getField(raw, ['uomkgtonnepiecem', 'uom', 'unit']).toLowerCase();
        const uom = (VALID_UOMS.has(uomRaw) ? uomRaw : '') as FastenerDetails['uom'] | '';
        const rate = getField(raw, ['rateinr', 'rate', 'price', 'askingprice']);
        const notes = getField(raw, ['notes', 'note', 'remarks']);

        const rowIssues: string[] = [];
        if (item_name.length < 2) rowIssues.push('Item Name missing');
        if (threadRaw && threadRaw !== 'FT' && threadRaw !== 'HT') rowIssues.push('Thread must be FT or HT');
        if (!size) rowIssues.push('Size missing');
        if (!grade) rowIssues.push('Grade missing');
        if (!finish) rowIssues.push('Finish missing');
        if (!standard) rowIssues.push('Standard missing');
        if (!quantity || Number(quantity) <= 0 || Number.isNaN(Number(quantity))) {
          rowIssues.push('Positive Quantity required');
        }
        if (!uom) rowIssues.push('UOM must be kg, tonne, piece, or metre');
        if (!rate || Number(rate) <= 0 || Number.isNaN(Number(rate))) {
          rowIssues.push('Positive Rate required');
        }

        if (rowIssues.length > 0) {
          errors.push(`Row ${rowNumber}: ${rowIssues.join(', ')}`);
        } else {
          parsed.push({
            rowNumber,
            item_name,
            thread,
            size,
            material,
            grade,
            stamp,
            finish,
            standard,
            quantity,
            uom: uom as FastenerDetails['uom'],
            rate,
            notes,
          });
        }
      });

      setValidRows(parsed);
      setRowErrors(errors);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to parse Excel file.',
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  async function handleBulkUpload() {
    if (validRows.length === 0 || busy) return;
    setBusy(true);
    setErrorMsg('');
    setResultMsg('');
    let uploaded = 0;
    const failed: string[] = [];

    for (const row of validRows) {
      setProgress(`Uploading ${uploaded + 1} of ${validRows.length}...`);
      try {
        await partnerApi.upsertListing(null, businessId, {
          item_name: row.item_name,
          thread: row.thread,
          size: row.size,
          material: row.material,
          grade: row.grade,
          stamp: row.stamp,
          finish: row.finish,
          standard: row.standard,
          uom: row.uom,
          quantity: row.quantity,
          rate: row.rate,
          notes: row.notes,
        });
        uploaded += 1;
      } catch (err) {
        failed.push(
          `Row ${row.rowNumber} (${row.item_name}): ${err instanceof Error ? err.message : 'Failed'}`,
        );
      }
    }

    setBusy(false);
    setProgress('');
    if (uploaded > 0) {
      setResultMsg(
        `Successfully added ${uploaded} fastener listing${uploaded === 1 ? '' : 's'} to your inventory.`,
      );
      setValidRows([]);
      onUploaded();
    }
    if (failed.length > 0) {
      setRowErrors((prev) => [...prev, ...failed]);
    }
  }

  return (
    <section
      className="fti-card"
      style={{
        display: 'grid',
        gap: 14,
        borderLeft: '4px solid var(--fti-blue)',
        background: 'linear-gradient(135deg, #FFFFFF 0%, #F7FAFF 100%)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h3
            style={{
              margin: 0,
              fontSize: 17,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <FileSpreadsheet size={20} color="var(--fti-blue)" />
            Bulk Upload Fastener Stock via Excel
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--fti-muted)' }}>
            Download the FTI Excel format, fill in your fastener rows, and upload in bulk.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleDownloadFormat}
            className="fti-btn fti-btn-secondary"
          >
            <Download size={15} />
            Download Excel Format
          </button>

          <label className="fti-btn fti-btn-primary" style={{ cursor: 'pointer' }}>
            <Upload size={15} />
            Select Excel File
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              style={{ display: 'none' }}
              onChange={(e) => void handleFileChange(e)}
            />
          </label>
        </div>
      </div>

      {errorMsg && (
        <div
          style={{
            background: 'var(--fti-red-light)',
            border: '1px solid var(--fti-red-border)',
            color: 'var(--fti-red)',
            padding: '10px 12px',
            borderRadius: 9,
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          {errorMsg}
        </div>
      )}

      {resultMsg && (
        <div
          style={{
            background: 'var(--fti-green-bg)',
            border: '1px solid rgba(21,128,61,0.2)',
            color: 'var(--fti-green)',
            padding: '10px 12px',
            borderRadius: 9,
            fontSize: 13,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <CheckCircle2 size={16} />
          <span>{resultMsg}</span>
        </div>
      )}

      {rowErrors.length > 0 && (
        <div
          style={{
            background: 'var(--fti-amber-bg)',
            border: '1px solid rgba(180,83,9,0.25)',
            color: 'var(--fti-amber)',
            padding: '10px 12px',
            borderRadius: 9,
            fontSize: 12.5,
            display: 'grid',
            gap: 4,
          }}
        >
          <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <AlertTriangle size={15} />
            Skipped / Invalid Rows ({rowErrors.length})
          </div>
          {rowErrors.slice(0, 6).map((err, i) => (
            <div key={i}>{err}</div>
          ))}
          {rowErrors.length > 6 && (
            <div>…and {rowErrors.length - 6} more row issues.</div>
          )}
        </div>
      )}

      {validRows.length > 0 && (
        <div style={{ display: 'grid', gap: 10 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 10,
            }}
          >
            <div style={{ fontSize: 13.5, fontWeight: 700 }}>
              Ready from <span style={{ color: 'var(--fti-blue)' }}>{fileName}</span>:{' '}
              {validRows.length} valid fastener item{validRows.length === 1 ? '' : 's'}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleBulkUpload()}
              className="fti-btn fti-btn-brand"
            >
              <Upload size={15} />
              {busy ? progress : `Publish ${validRows.length} Items to Inventory`}
            </button>
          </div>

          <div style={{ overflowX: 'auto', maxHeight: 240, border: '1px solid var(--fti-line)', borderRadius: 9 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: 'var(--fti-bg)', textAlign: 'left', borderBottom: '1px solid var(--fti-line)' }}>
                  <th style={{ padding: '7px 10px' }}>Row</th>
                  <th style={{ padding: '7px 10px' }}>Item</th>
                  <th style={{ padding: '7px 10px' }}>Thread / Size</th>
                  <th style={{ padding: '7px 10px' }}>Grade / Finish</th>
                  <th style={{ padding: '7px 10px' }}>Qty</th>
                  <th style={{ padding: '7px 10px' }}>Rate</th>
                </tr>
              </thead>
              <tbody>
                {validRows.map((row) => (
                  <tr key={row.rowNumber} style={{ borderBottom: '1px solid var(--fti-line)' }}>
                    <td style={{ padding: '7px 10px', color: 'var(--fti-muted)' }}>#{row.rowNumber}</td>
                    <td style={{ padding: '7px 10px', fontWeight: 600 }}>{row.item_name}</td>
                    <td style={{ padding: '7px 10px' }}>{row.thread} · {row.size}</td>
                    <td style={{ padding: '7px 10px' }}>{row.grade} · {row.finish}</td>
                    <td style={{ padding: '7px 10px', fontWeight: 600 }}>{row.quantity} {row.uom}</td>
                    <td style={{ padding: '7px 10px', fontWeight: 600 }}>₹{row.rate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
