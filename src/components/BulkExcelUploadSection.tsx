import { useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import { partnerApi } from '../lib/api';
import { normalizeCategoryInput } from '../lib/categories';
import type { ListingUom, UpsertListingPayload } from '../lib/types';

interface BulkExcelUploadSectionProps {
  businessId: string;
  onUploaded: () => void;
}

type ParsedRow = UpsertListingPayload & { rowNumber: number };

const VALID_UOMS = new Set<ListingUom>([
  'kg',
  'tonne',
  'piece',
  'metre',
  'set',
  'kit',
  'pair',
  'box',
  'sheet',
  'bundle',
]);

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
      'Category (fastener/tractor_part/rotavator_part/roofing_sheet/tmt_bar/other)',
      'Item Name',
      'Brand / Make',
      'Thread (FT/HT)',
      'Size / Dimension',
      'Material',
      'Grade',
      'Stamp / Family',
      'Finish / Color',
      'Standard / Part Number',
      'Quantity',
      'UOM (piece/kg/tonne/metre/set/kit/pair/box/sheet/bundle)',
      'Rate (INR)',
      'Notes',
    ];
    const sampleRows = [
      [
        'fastener',
        'Hex Head Bolt',
        'FTI',
        'FT',
        'M12 x 50 mm',
        'Carbon Steel',
        '8.8',
        'Bolts',
        'Zinc Plated',
        'DIN 933',
        1500,
        'kg',
        92.5,
        'Packed in 25kg bags',
      ],
      [
        'tractor_part',
        'Clutch Plate Assembly',
        'Valeo',
        '',
        '12 inch',
        'Forged Steel',
        'OEM Grade',
        'Clutch & Transmission',
        '',
        '006002451B1',
        40,
        'set',
        1850,
        'Compatible with Mahindra 575 DI',
      ],
      [
        'rotavator_part',
        'L-Type Rotavator Blade',
        'Shaktiman',
        '',
        '7 mm',
        'Boron Steel',
        'Standard',
        'Blades',
        '',
        'RT-BL-07',
        500,
        'piece',
        145,
        'Fits Shaktiman & Fieldking',
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    ws['!cols'] = [
      { wch: 24 },
      { wch: 22 },
      { wch: 14 },
      { wch: 14 },
      { wch: 16 },
      { wch: 16 },
      { wch: 12 },
      { wch: 18 },
      { wch: 16 },
      { wch: 18 },
      { wch: 10 },
      { wch: 14 },
      { wch: 12 },
      { wch: 28 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Partner Inventory');
    XLSX.writeFile(wb, 'FTI-Partner-Mart-Template.xlsx');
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
        throw new Error('The Excel sheet is empty. Add at least one product row.');
      }

      const parsed: ParsedRow[] = [];
      const errors: string[] = [];

      rawRows.forEach((raw, idx) => {
        const rowNumber = idx + 2;
        const rawCat = getField(raw, ['category', 'cat']);
        const category = normalizeCategoryInput(rawCat);
        const item_name = getField(raw, ['itemname', 'productname', 'fastenername', 'item', 'materialname']);
        const brand = getField(raw, ['brand', 'make']);
        const threadRaw = getField(raw, ['threadftht', 'thread']).toUpperCase();
        const thread: 'FT' | 'HT' = threadRaw === 'HT' ? 'HT' : 'FT';
        const size = getField(raw, ['sizedimension', 'size', 'dimension']);
        const material = getField(raw, ['material']) || 'Carbon Steel';
        const grade = getField(raw, ['grade']);
        const stamp = getField(raw, ['stampfamily', 'stamp', 'headstamp', 'family']) || 'Standard';
        const finish = getField(raw, ['finishcolor', 'finish', 'surfacefinish', 'coating']);
        const standard = getField(raw, ['standardpartnumber', 'standard', 'din', 'is', 'partnumber']);
        const quantity = getField(raw, ['quantity', 'qty', 'availablequantity']);
        const uomRaw = getField(raw, ['uom', 'unit']).toLowerCase() as ListingUom;
        const uom = VALID_UOMS.has(uomRaw) ? uomRaw : null;
        const rate = getField(raw, ['rateinr', 'rate', 'price', 'askingprice']);
        const notes = getField(raw, ['notes', 'note', 'remarks']);

        const rowIssues: string[] = [];
        if (!category) {
          rowIssues.push('Raw steel materials are not allowed');
        }
        if (item_name.length < 2) rowIssues.push('Item Name missing');
        if (category === 'fastener') {
          if (threadRaw && threadRaw !== 'FT' && threadRaw !== 'HT') rowIssues.push('Thread must be FT or HT');
          if (!size) rowIssues.push('Size missing');
          if (!grade) rowIssues.push('Grade missing');
          if (!finish) rowIssues.push('Finish missing');
          if (!standard) rowIssues.push('Standard missing');
        }
        if (!quantity || Number(quantity) <= 0 || Number.isNaN(Number(quantity))) {
          rowIssues.push('Positive Quantity required');
        }
        if (!uom) rowIssues.push('Valid UOM required');
        if (!rate || Number(rate) <= 0 || Number.isNaN(Number(rate))) {
          rowIssues.push('Positive Rate required');
        }

        if (rowIssues.length > 0 || !category || !uom) {
          errors.push(`Row ${rowNumber}: ${rowIssues.join(', ')}`);
        } else {
          parsed.push({
            rowNumber,
            category,
            item_name,
            in_stock: true,
            uom,
            quantity,
            rate,
            notes,
            ...(category === 'fastener'
              ? { thread, size, material, grade, stamp, finish, standard }
              : {}),
            product_details: {
              brand: brand || undefined,
              size: size || undefined,
              material: material || undefined,
              grade: grade || undefined,
              sub_category: stamp !== 'Standard' ? stamp : undefined,
              part_number: standard || undefined,
              coating_color: finish || undefined,
            },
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
        const { rowNumber: _, ...payload } = row;
        await partnerApi.upsertListing(null, businessId, payload);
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
        `Successfully added ${uploaded} product listing${uploaded === 1 ? '' : 's'} to FTI Partner Mart.`,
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
            Bulk Upload Inventory via Excel
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--fti-muted)' }}>
            Supports Fasteners, Tractor Parts, Rotavator Parts, Roofing Sheet, TMT Bar &amp; Other Parts (existing fastener sheets also work).
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={handleDownloadFormat}
            className="fti-btn fti-btn-secondary"
          >
            <Download size={15} />
            Download Template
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
          {rowErrors.length > 6 && <div>…and {rowErrors.length - 6} more row issues.</div>}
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
              {validRows.length} valid item{validRows.length === 1 ? '' : 's'}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleBulkUpload()}
              className="fti-btn fti-btn-brand"
            >
              <Upload size={15} />
              {busy ? progress : `Publish ${validRows.length} Items`}
            </button>
          </div>

          <div style={{ overflowX: 'auto', maxHeight: 240, border: '1px solid var(--fti-line)', borderRadius: 9 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 12.5 }}>
              <thead>
                <tr style={{ background: 'var(--fti-bg)', textAlign: 'left', borderBottom: '1px solid var(--fti-line)' }}>
                  <th style={{ padding: '7px 10px' }}>Row</th>
                  <th style={{ padding: '7px 10px' }}>Category</th>
                  <th style={{ padding: '7px 10px' }}>Item</th>
                  <th style={{ padding: '7px 10px' }}>Qty</th>
                  <th style={{ padding: '7px 10px' }}>Rate</th>
                </tr>
              </thead>
              <tbody>
                {validRows.map((row) => (
                  <tr key={row.rowNumber} style={{ borderBottom: '1px solid var(--fti-line)' }}>
                    <td style={{ padding: '7px 10px', color: 'var(--fti-muted)' }}>#{row.rowNumber}</td>
                    <td style={{ padding: '7px 10px', textTransform: 'capitalize' }}>{row.category.replace('_', ' ')}</td>
                    <td style={{ padding: '7px 10px', fontWeight: 600 }}>{row.item_name}</td>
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
