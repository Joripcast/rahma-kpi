import { db, getAllAttributes, normalizeHexColor } from '../../../../src/db.js';
import { requireAuth } from '../../../../src/lib/auth.js';
import {
  jsonOk,
  jsonError,
  parseJsonBody,
  handleRouteError
} from '../../../../src/lib/api-utils.js';

export async function PUT(req, context) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const { id: attrId } = await context.params;
    const body = await parseJsonBody(req);
    const { name, attribute_group, hex_color, description } = body;

    const existing = await db.get(`SELECT * FROM kpi_attributes WHERE id = ?`, attrId);
    if (!existing) {
      return jsonError('Atribut KPI tidak ditemukan.', 404);
    }

    const validHex = hex_color ? normalizeHexColor(hex_color) : existing.hex_color;
    if (!validHex) {
      return jsonError('Format kode HEX tidak valid. Gunakan #RRGGBB (contoh: #10B981).', 400);
    }

    const nextName = name && name.trim() ? name.trim() : existing.name;
    const duplicate = await db.get(
      `SELECT id FROM kpi_attributes WHERE LOWER(name) = LOWER(?) AND id != ?`,
      nextName,
      attrId
    );
    if (duplicate) {
      return jsonError(`Nama atribut "${nextName}" sudah digunakan atribut lain.`, 409);
    }

    await db.run(
      `UPDATE kpi_attributes
       SET name = ?,
           attribute_group = ?,
           hex_color = ?,
           description = ?
       WHERE id = ?`,
      nextName,
      attribute_group || existing.attribute_group,
      validHex,
      description !== undefined ? description.trim() : existing.description,
      attrId
    );

    return jsonOk({
      message: `Atribut "${nextName}" (${validHex}) berhasil diperbarui di seluruh sistem.`,
      attributes: await getAllAttributes()
    });
  } catch (err) {
    return handleRouteError(err);
  }
}

export async function DELETE(req, context) {
  try {
    const { errorResponse } = await requireAuth(req, { cpmdOnly: true });
    if (errorResponse) return errorResponse;

    const { id: attrId } = await context.params;
    const existing = await db.get(`SELECT * FROM kpi_attributes WHERE id = ?`, attrId);
    if (!existing) {
      return jsonError('Atribut KPI tidak ditemukan.', 404);
    }

    const usedRow = await db.get(
      `SELECT COUNT(*) as cnt FROM kpi_attribute_assignments WHERE attribute_id = ?`,
      attrId
    );
    if (usedRow && Number(usedRow.cnt) > 0) {
      return jsonError(
        `Atribut "${existing.name}" sedang digunakan oleh ${usedRow.cnt} KPI aktif. Lepaskan atribut dari KPI terkait terlebih dahulu sebelum menghapus.`,
        409
      );
    }

    await db.run(`DELETE FROM kpi_attributes WHERE id = ?`, attrId);
    return jsonOk({
      message: `Atribut "${existing.name}" berhasil dihapus.`,
      attributes: await getAllAttributes()
    });
  } catch (err) {
    return handleRouteError(err);
  }
}
