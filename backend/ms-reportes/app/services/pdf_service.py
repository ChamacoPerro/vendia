import io
import os
from datetime import datetime
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, KeepTogether, HRFlowable, Image
)
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch

def generate_sales_pdf(ventas_list, sucursal="VendIA Sucursal Central Pachuca", clima_info=None):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()
    
    # Estilos personalizados
    header_style = ParagraphStyle(
        'HeaderInstitution',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=13,
        leading=16,
        textColor=colors.HexColor('#1E3A8A')
    )
    
    sub_header_style = ParagraphStyle(
        'SubHeader',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        textColor=colors.HexColor('#64748B')
    )

    title_style = ParagraphStyle(
        'MainTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=18,
        leading=22,
        textColor=colors.HexColor('#0F172A'),
        spaceAfter=10
    )

    cell_style = ParagraphStyle(
        'CellText',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8,
        leading=10,
        textColor=colors.HexColor('#1E293B')
    )

    cell_bold = ParagraphStyle(
        'CellBold',
        parent=cell_style,
        fontName='Helvetica-Bold'
    )

    story = []

    # 1. ENCABEZADO INSTITUCIONAL CON LOGOTIPO
    logo_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'assets', 'vendia_logo.png'))
    header_texts = [
        Paragraph("UNIVERSIDAD POLITÉCNICA DE PACHUCA", header_style),
        Paragraph("Ingeniería en Software · Arquitectura Web Orientada a Servicios (AWOS)", sub_header_style),
        Paragraph("Sistema VendIA: Gestión de Ventas Multiplataforma con SOA, Nube e IA", sub_header_style)
    ]
    if os.path.exists(logo_path):
        logo_img = Image(logo_path, width=2.0 * inch, height=0.625 * inch)
        hdr_table = Table([[logo_img, header_texts]], colWidths=[2.15 * inch, 5.15 * inch])
        hdr_table.setStyle(TableStyle([
            ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
            ('LEFTPADDING', (0, 0), (-1, -1), 0),
            ('RIGHTPADDING', (0, 0), (-1, -1), 0),
            ('TOPPADDING', (0, 0), (-1, -1), 0),
            ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
        ]))
        story.append(hdr_table)
    else:
        for p in header_texts:
            story.append(p)
    story.append(HRFlowable(width="100%", thickness=2, color=colors.HexColor('#1E3A8A'), spaceAfter=15, spaceBefore=6))

    # 2. TÍTULO Y METADATOS
    fecha_emision = datetime.now().strftime("%d/%m/%Y %H:%M:%S")
    story.append(Paragraph("Reporte General de Transacciones y Ventas", title_style))
    
    clima_txt = ""
    if clima_info:
        clima_txt = f" | Clima actual: {clima_info.get('temperatura')}°C {clima_info.get('descripcion')}"

    meta_text = f"<b>Sucursal:</b> {sucursal} | <b>Fecha de Emisión:</b> {fecha_emision}{clima_txt}"
    story.append(Paragraph(meta_text, sub_header_style))
    story.append(Spacer(1, 15))

    # 3. TARJETAS / RESUMEN DE KPIS
    total_mxn = sum(float(v.get('total', 0)) for v in ventas_list)
    total_usd = sum(float(v.get('totalUSD', 0)) for v in ventas_list)
    num_ventas = len(ventas_list)
    ticket_promedio = total_mxn / num_ventas if num_ventas > 0 else 0

    kpi_data = [
        [
            Paragraph("<b>TOTAL VENTAS (MXN)</b>", cell_bold),
            Paragraph("<b>TOTAL VENTAS (USD)</b>", cell_bold),
            Paragraph("<b>TRANSACCIONES</b>", cell_bold),
            Paragraph("<b>TICKET PROMEDIO</b>", cell_bold)
        ],
        [
            Paragraph(f"<font size=12 color='#0D9488'><b>${total_mxn:,.2f}</b></font>", styles['Normal']),
            Paragraph(f"<font size=12 color='#2563EB'><b>${total_usd:,.2f}</b></font>", styles['Normal']),
            Paragraph(f"<font size=12 color='#475569'><b>{num_ventas}</b></font>", styles['Normal']),
            Paragraph(f"<font size=12 color='#0D9488'><b>${ticket_promedio:,.2f}</b></font>", styles['Normal'])
        ]
    ]

    t_kpis = Table(kpi_data, colWidths=[1.8*inch, 1.8*inch, 1.8*inch, 1.8*inch])
    t_kpis.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), colors.HexColor('#F8FAFC')),
        ('BOX', (0,0), (-1,-1), 1, colors.HexColor('#CBD5E1')),
        ('INNERGRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('ALIGN', (0,0), (-1,-1), 'CENTER'),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,0), (-1,-1), 8),
        ('BOTTOMPADDING', (0,0), (-1,-1), 8),
    ]))
    story.append(t_kpis)
    story.append(Spacer(1, 20))

    # 4. TABLA DETALLADA DE VENTAS
    story.append(Paragraph("<b>Desglose de Transacciones Registradas</b>", ParagraphStyle('Sub', parent=styles['Heading2'], fontSize=12, textColor=colors.HexColor('#1E293B'))))
    story.append(Spacer(1, 6))

    table_data = [
        [
            Paragraph("<b>Folio</b>", cell_bold),
            Paragraph("<b>Fecha y Hora</b>", cell_bold),
            Paragraph("<b>Vendedor</b>", cell_bold),
            Paragraph("<b>Artículos</b>", cell_bold),
            Paragraph("<b>Total MXN</b>", cell_bold),
            Paragraph("<b>Total USD</b>", cell_bold),
            Paragraph("<b>Estado</b>", cell_bold)
        ]
    ]

    for v in ventas_list:
        raw_fecha = v.get('fecha', '')
        if isinstance(raw_fecha, str) and 'T' in raw_fecha:
            try:
                dt = datetime.fromisoformat(raw_fecha.replace('Z', '+00:00'))
                fecha_str = dt.strftime("%d/%m/%Y %H:%M")
            except:
                fecha_str = raw_fecha[:16]
        else:
            fecha_str = str(raw_fecha)[:16]

        items_str = ", ".join([f"{it.get('nombre', '')} (x{it.get('cantidad', 1)})" for it in v.get('items', [])])
        if len(items_str) > 35:
            items_str = items_str[:32] + "..."

        table_data.append([
            Paragraph(v.get('folio', 'N/A'), cell_bold),
            Paragraph(fecha_str, cell_style),
            Paragraph(v.get('vendedorNombre', 'Vendedor'), cell_style),
            Paragraph(items_str, cell_style),
            Paragraph(f"${float(v.get('total', 0)):,.2f}", cell_bold),
            Paragraph(f"${float(v.get('totalUSD', 0)):,.2f}", cell_style),
            Paragraph(f"<font color='green'><b>{v.get('estado', 'completada').capitalize()}</b></font>", cell_style)
        ])

    col_widths = [1.0*inch, 1.2*inch, 1.4*inch, 2.0*inch, 1.0*inch, 0.9*inch, 0.9*inch]
    t_ventas = Table(table_data, colWidths=col_widths, repeatRows=1)
    t_ventas.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor('#1E3A8A')),
        ('TEXTCOLOR', (0,0), (-1,0), colors.white),
        ('ALIGN', (0,0), (-1,0), 'LEFT'),
        ('BOTTOMPADDING', (0,0), (-1,0), 6),
        ('TOPPADDING', (0,0), (-1,0), 6),
        ('ROWBACKGROUNDS', (0,1), (-1,-1), [colors.white, colors.HexColor('#F8FAFC')]),
        ('GRID', (0,0), (-1,-1), 0.5, colors.HexColor('#E2E8F0')),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
        ('TOPPADDING', (0,1), (-1,-1), 5),
        ('BOTTOMPADDING', (0,1), (-1,-1), 5),
    ]))

    story.append(t_ventas)
    story.append(Spacer(1, 25))

    # 5. PIE DE PÁGINA Y NOTAS
    story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E2E8F0'), spaceAfter=8))
    footer_text = "VendIA Platform · Documento generado automáticamente por el Microservicio ms-reportes (FastAPI / ReportLab) · UPP AWOS"
    story.append(Paragraph(footer_text, ParagraphStyle('Footer', parent=styles['Normal'], fontSize=7.5, textColor=colors.HexColor('#94A3B8'), alignment=1)))

    doc.build(story)
    buffer.seek(0)
    return buffer.getvalue()
