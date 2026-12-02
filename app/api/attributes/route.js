import { db, getAllAttributes, normalizeHexColor } from '../../../src/db.js';
import { requireAuth } from '../../../src/lib/auth.js';
import {
  ALLOWED_ATTR_GROUPS,
  jsonOk,
  jsonError,
  parseJsonBody,
  handleRouteError
} from '../../../src/lib/api-utils.js';

export async function GET(req) {
  try {
    const { errorResponse } = await requireAuth(req);
    if (errorResponse) return errorResponse;
    return jsonOk({ attributes: await getAllAttributes() });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function POST(req) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const body = await parseJsonBody(req);
    const { name, attribute_group = 'CATEGORY', hex_color, description = '' } = body;

    if (!name || !name.trim()) {
      return jsonError('Nama atribut KPI wajib diisi.', 400);
    }
    if (!ALLOWED_ATTR_GROUPS.has(attribute_group)) {
      return jsonError('Kelompok atribut KPI tidak valid.', 400);
    }

    const validHex = normalizeHexColor(hex_color);
    if (!validHex) {
      return jsonError(
        'Format warna aksen tidak valid. Gunakan format kode HEX 6-digit (#RRGGBB), contoh: #2563EB.',
        400
      );
    }

    const duplicate = await db.get(
      `SELECT id FROM kpi_attributes WHERE LOWER(name) = LOWER(?)`,
      name.trim()
    );
    if (duplicate) {
      return jsonError(`Atribut dengan nama "${name.trim()}" sudah terdaftar.`, 409);
    }

    const id = `attr-${Date.now()}`;
    await db.run(
      `INSERT INTO kpi_attributes (id, attribute_group, name, hex_color, description)
       VALUES (?, ?, ?, ?, ?)`,
      id,
      attribute_group,
      name.trim(),
      validHex,
      description.trim()
    );

    return jsonOk(
      {
        message: `Atribut "${name.trim()}" (${validHex}) berhasil ditambahkan.`,
        attributes: await getAllAttributes()
      },
      201
    );
  } catch (err) {
    return handleRouteError(err);
  }
}
