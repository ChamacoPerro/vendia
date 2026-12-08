import io
import os
from datetime import datetime
import openpyxl
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.drawing.image import Image as XLImage

def generate_sales_excel(ventas_list, productos_list=None):
    wb = openpyxl.Workbook()

    # Estilos comunes
    font_title = Font(name='Calibri', size=16, bold=True, color='1E3A8A')
    font_subtitle = Font(name='Calibri', size=10, italic=True, color='64748B')
    font_header = Font(name='Calibri', size=11, bold=True, color='FFFFFF')
    font_bold = Font(name='Calibri', size=11, bold=True)
    font_normal = Font(name='Calibri', size=10)

    fill_header = PatternFill(start_color='1E3A8A', end_color='1E3A8A', fill_type='solid')
    fill_sub_header = PatternFill(start_color='0D9488', end_color='0D9488', fill_type='solid')
    fill_zebra = PatternFill(start_color='F8FAFC', end_color='F8FAFC', fill_type='solid')
    fill_alert = PatternFill(start_color='FEE2E2', end_color='FEE2E2', fill_type='solid')

    border_thin = Border(
        left=Side(style='thin', color='E2E8F0'),
        right=Side(style='thin', color='E2E8F0'),
        top=Side(style='thin', color='E2E8F0'),
        bottom=Side(style='thin', color='E2E8F0')
    )

    # -------------------------------------------------------------------------
    # Hoja 1: Resumen Ejecutivo
    # -------------------------------------------------------------------------
    ws1 = wb.active
    ws1.title = "Resumen Ejecutivo"
    ws1.views.sheetView[0].showGridLines = True

    ws1['A1'] = "VendIA - Sistema de Gestión de Ventas Multiplataforma"
    ws1['A1'].font = font_title
    ws1['A2'] = f"Reporte Ejecutivo Consolidado | Fecha: {datetime.now().strftime('%d/%m/%Y %H:%M')}"
    ws1['A2'].font = font_subtitle

    logo_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'assets', 'vendia_logo.png'))
    if os.path.exists(logo_path):
        try:
            xl_logo = XLImage(logo_path)
            xl_logo.width = 190
            xl_logo.height = 60
            ws1.add_image(xl_logo, 'E1')
        except Exception:
            pass

    # KPIs
    total_mxn = sum(float(v.get('total', 0)) for v in ventas_list)
    total_usd = sum(float(v.get('totalUSD', 0)) for v in ventas_list)
    total_tx = len(ventas_list)
    ticket_promedio = total_mxn / total_tx if total_tx > 0 else 0

    kpi_headers = ["Indicador Clave", "Valor Registrado", "Moneda / Unidad"]
    ws1.append([])
    ws1.append(kpi_headers)
    kpi_row_idx = 4
    for col_idx in range(1, 4):
        cell = ws1.cell(row=kpi_row_idx, column=col_idx)
        cell.font = font_header
        cell.fill = fill_sub_header
        cell.alignment = Alignment(horizontal='center')

    kpi_rows = [
        ("Ventas Totales Brutas", total_mxn, "MXN ($)"),
        ("Ventas Convertidas (Frankfurter API)", total_usd, "USD ($)"),
        ("Número Total de Transacciones", total_tx, "Operaciones"),
        ("Ticket Promedio por Venta", ticket_promedio, "MXN ($)")
    ]

    for kpi in kpi_rows:
        ws1.append([kpi[0], kpi[1], kpi[2]])
        row_id = ws1.max_row
        ws1.cell(row=row_id, column=1).font = font_bold
        ws1.cell(row=row_id, column=2).font = font_bold
        if isinstance(kpi[1], float):
            ws1.cell(row=row_id, column=2).number_format = '$#,##0.00'
        for col in range(1, 4):
            ws1.cell(row=row_id, column=col).border = border_thin

    # -------------------------------------------------------------------------
    # Hoja 2: Detalle de Ventas
    # -------------------------------------------------------------------------
    ws2 = wb.create_sheet(title="Detalle de Ventas")
    ws2.views.sheetView[0].showGridLines = True

    ws2['A1'] = "Registro Histórico de Transacciones de Venta"
    ws2['A1'].font = font_title

    headers_ventas = [
        "Folio", "Fecha", "Vendedor", "Artículos (Partidas)", 
        "Total MXN", "Tipo Cambio USD", "Total USD", "Estado"
    ]
    ws2.append([])
    ws2.append(headers_ventas)

    for col_idx in range(1, len(headers_ventas) + 1):
        cell = ws2.cell(row=3, column=col_idx)
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal='center')

    for idx, v in enumerate(ventas_list):
        items_str = ", ".join([f"{it.get('nombre', '')} (x{it.get('cantidad', 1)})" for it in v.get('items', [])])
        fecha_val = str(v.get('fecha', ''))[:16].replace('T', ' ')
        row = [
            v.get('folio', ''),
            fecha_val,
            v.get('vendedorNombre', 'Vendedor'),
            items_str,
            float(v.get('total', 0)),
            float(v.get('tipoCambioUSD', 0.052)),
            float(v.get('totalUSD', 0)),
            v.get('estado', 'completada').capitalize()
        ]
        ws2.append(row)
        curr_row = ws2.max_row
        for col_idx in range(1, len(headers_ventas) + 1):
            c = ws2.cell(row=curr_row, column=col_idx)
            c.font = font_normal
            c.border = border_thin
            if idx % 2 == 1:
                c.fill = fill_zebra
        ws2.cell(row=curr_row, column=5).number_format = '$#,##0.00'
        ws2.cell(row=curr_row, column=6).number_format = '0.0000'
        ws2.cell(row=curr_row, column=7).number_format = '$#,##0.00'

    # -------------------------------------------------------------------------
    # Hoja 3: Inventario y Alertas (si se proporcionan productos)
    # -------------------------------------------------------------------------
    if productos_list:
        ws3 = wb.create_sheet(title="Inventario y Existencias")
        ws3.views.sheetView[0].showGridLines = True
        ws3['A1'] = "Catálogo de Productos y Estado de Existencias (PostgreSQL)"
        ws3['A1'].font = font_title

        headers_prods = ["ID", "SKU", "Nombre del Producto", "Categoría", "Precio MXN", "Stock Actual", "Stock Mínimo", "Alerta Stock"]
        ws3.append([])
        ws3.append(headers_prods)

        for col_idx in range(1, len(headers_prods) + 1):
            cell = ws3.cell(row=3, column=col_idx)
            cell.font = font_header
            cell.fill = fill_header
            cell.alignment = Alignment(horizontal='center')

        for idx, p in enumerate(productos_list):
            stock = int(p.get('stock', 0))
            stock_min = int(p.get('stock_minimo', 5))
            es_bajo = stock <= stock_min
            alerta = "REABASTECER" if es_bajo else "OK"

            row = [
                p.get('id', 0),
                p.get('sku', ''),
                p.get('nombre', ''),
                p.get('categoria_nombre', 'General'),
                float(p.get('precio', 0)),
                stock,
                stock_min,
                alerta
            ]
            ws3.append(row)
            curr_row = ws3.max_row
            for col_idx in range(1, len(headers_prods) + 1):
                c = ws3.cell(row=curr_row, column=col_idx)
                c.font = font_normal
                c.border = border_thin
                if es_bajo:
                    c.fill = fill_alert
            ws3.cell(row=curr_row, column=5).number_format = '$#,##0.00'

    # Autoajustar ancho de columnas para todas las hojas
    for ws in wb.worksheets:
        for col in ws.columns:
            max_len = 0
            col_letter = get_column_letter(col[0].column)
            for cell in col:
                val = str(cell.value or '')
                if len(val) > max_len and len(val) < 60:
                    max_len = len(val)
            ws.column_dimensions[col_letter].width = max(max_len + 4, 12)

    buffer = io.BytesIO()
    wb.save(buffer)
    buffer.seek(0)
    return buffer.getvalue()
