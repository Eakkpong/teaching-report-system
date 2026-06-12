// pdf-utils.js

/**
 * ฟังก์ชันหลักในการ Render และ Download PDF แบบประหยัด Memory
 * @param {string} htmlContent - HTML String ของเอกสาร
 * @param {string} filename - ชื่อไฟล์ที่ต้องการเซฟ
 */
async function exportPDF(htmlContent, filename) {
    // 1. สร้าง DOM จำลอง
    const container = document.createElement('div');
    container.style.position = 'fixed'; 
    container.style.top = '0';
    container.style.left = '-9999px';
    container.style.zIndex = '-9999';
    container.innerHTML = htmlContent;
    document.body.appendChild(container);

    // 2. ให้เวลาเบราว์เซอร์ดาวน์โหลดรูปภาพ (โลโก้ / รูปประกอบ)
    await new Promise(r => setTimeout(r, 1500)); 

    try {
        const { jsPDF } = window.jspdf;
        const targetElement = container.firstElementChild || container;
        
        const canvas = await html2canvas(targetElement, { 
            scale: 2, 
            useCORS: true, 
            width: 794, 
            windowWidth: 794,
            backgroundColor: '#ffffff'
        });
        
        const imgData = canvas.toDataURL('image/jpeg', 0.98);
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfW = 210; 
        const pdfH = (canvas.height * pdfW) / canvas.width; 
        
        let y = 0; 
        const pageHeight = 297; 
        const tolerance = 2; 
        
        while (y < pdfH - tolerance) { 
            if (y > 0) pdf.addPage(); 
            pdf.addImage(imgData, 'JPEG', 0, -y, pdfW, pdfH); 
            y += pageHeight; 
        }
        
        pdf.save(filename);
    } catch (err) {
        console.error('PDF Generation Error:', err);
        alert('❌ เกิดข้อผิดพลาดในการสร้าง PDF: \n' + (err.message || err));
    } finally {
        document.body.removeChild(container);
    }
}

/**
 * Template สำหรับแบบบันทึกรายงานการสอน
 * 🌟 ดีไซน์ใหม่: โลโก้อยู่กึ่งกลางบนสุด ล็อคขนาด A4 (794x1122), ลายน้ำตรงกลาง, และหมายเหตุด้านล่าง
 */
function getReportPDFTemplate(report, sub, userFullName) {
    const fmt = (v) => v || '-'; 
    const fmtDate = (d) => d ? new Date(d).toLocaleDateString('th-TH', { dateStyle: 'long' }) : '-'; 
    const fmtTime = (t) => t ? t.substring(0, 5) : '-';
    
    const makeupText = report.is_makeup ? ` <strong style="color:#d35400;">(สอนชดเชย)</strong>` : '';

    return `
    <!-- ล็อคขนาดพื้นที่ 794x1122 px (เท่ากับกระดาษ A4) ป้องกันการขยายหน้า -->
    <div style="width: 794px; height: 1122px; background: #fff; position: relative; font-family: 'Sarabun', sans-serif; color: #222; overflow: hidden; box-sizing: border-box;">
        
        <!-- ลายน้ำตรงกลางกระดาษ (Watermark) -->
        <img src="https://agrxvmhxlfwmlxnmotpn.supabase.co/storage/v1/object/public/logo/logo.png" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); opacity: 0.12; width: 380px; z-index: 1; pointer-events: none;" crossorigin="anonymous">

        <!-- พื้นที่เนื้อหาหลักด้านบน (เว้นขอบบน 40px, ซ้ายขวา 50px) -->
        <div style="position: absolute; top: 40px; left: 50px; right: 50px; z-index: 2;">
            
            <!-- 🌟 ส่วนหัว โลโก้วิทยาลัยกึ่งกลางบนสุด -->
            <div style="text-align: center; border-bottom: 2px solid #1e3a5f; padding-bottom: 10px; margin-bottom: 12px;">
                <img src="https://agrxvmhxlfwmlxnmotpn.supabase.co/storage/v1/object/public/logo/logo.png" style="width: 75px; height: 75px; object-fit: contain; margin-bottom: 6px;" crossorigin="anonymous">
                <div style="font-size: 20px; font-weight: 800; color: #1e3a5f; line-height: 1.1;">แบบรายงานผลการจัดการเรียนการสอน หลักสูตรอนุปริญญา</div>
                <div style="font-size: 14px; color: #555; margin-top: 3px;">วิทยาลัยชุมชนสมุทรสาคร  (รายสัปดาห์)</div>
            </div>
            
            <!-- ตารางข้อมูลทั่วไป -->
            <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:10px; table-layout:fixed;">
                <tr>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700; width:15%;">วิชา</td>
                    <td style="padding:6px; border:1px solid #ddd; width:45%;">${fmt(sub.subject_code)} ${fmt(sub.subject_name)}</td>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700; width:15%;">ครั้งที่</td>
                    <td style="padding:6px; border:1px solid #ddd; width:25%; font-size:15px; font-weight:800; color:#1e3a5f;">${report.session_number} / 15</td>
                </tr>
                <tr>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700;">ผู้สอน</td>
                    <td style="padding:6px; border:1px solid #ddd;">${fmt(userFullName)}</td>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700;">วันที่สอน</td>
                    <td style="padding:6px; border:1px solid #ddd;">${fmtDate(report.teaching_date)}${makeupText}</td>
                </tr>
                <tr>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700;">เวลา</td>
                    <td style="padding:6px; border:1px solid #ddd;">${fmtTime(report.start_time)} – ${fmtTime(report.end_time)} น.</td>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700;">จำนวน นศ.</td>
                    <td style="padding:6px; border:1px solid #ddd;">${report.student_count || 0} คน</td>
                </tr>
                <tr>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700;">กลุ่มเรียน</td>
                    <td style="padding:6px; border:1px solid #ddd;">${fmt(sub.section_group)}</td>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700;">สาขาวิชา</td>
                    <td style="padding:6px; border:1px solid #ddd;">${fmt(sub.major)}</td>
                </tr>
            </table>

            <!-- ตารางรายละเอียดการสอน -->
            <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:10px; table-layout:fixed; word-wrap:break-word;">
                <tr>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700; width:25%;">หัวข้อที่สอน</td>
                    <td style="padding:6px; border:1px solid #ddd; font-weight:700; color:#1e3a5f; width:75%;">${fmt(report.topic)}</td>
                </tr>
                <tr>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700; vertical-align:top;">สรุปเนื้อหา</td>
                    <td style="padding:6px; border:1px solid #ddd; white-space:pre-wrap; min-height:40px;">${fmt(report.summary)}</td>
                </tr>
                <tr>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700; vertical-align:top;">ปัญหาที่พบ</td>
                    <td style="padding:6px; border:1px solid #ddd; white-space:pre-wrap;">${fmt(report.problems)}</td>
                </tr>
                <tr>
                    <td style="padding:6px; border:1px solid #ddd; background:#f0f4f8; font-weight:700; vertical-align:top;">แนวทางแก้ไข</td>
                    <td style="padding:6px; border:1px solid #ddd; white-space:pre-wrap;">${fmt(report.solutions)}</td>
                </tr>
            </table>

            <!-- ภาพประกอบการสอน -->
            ${(report.image1_url || report.image2_url) ? `
            <div style="margin-top:10px;">
                <div style="font-weight:700; margin-bottom:6px; font-size:13px; color:#1e3a5f;">📷 ภาพประกอบการสอน</div>
                <div style="display:flex; justify-content:center; gap:15px;">
                    ${report.image1_url ? `<img src="${report.image1_url}" style="max-width:48%; max-height:165px; object-fit:contain; border:1px solid #ddd; border-radius:6px; padding:4px;" crossorigin="anonymous">` : ''}
                    ${report.image2_url ? `<img src="${report.image2_url}" style="max-width:48%; max-height:165px; object-fit:contain; border:1px solid #ddd; border-radius:6px; padding:4px;" crossorigin="anonymous">` : ''}
                </div>
            </div>` : ''}
        </div>

        <!-- 🌟 พื้นที่ส่วนท้าย (ตรึงติดขอบกระดาษด้านล่าง 30px เสมอ) -->
        <div style="position: absolute; bottom: 30px; left: 50px; right: 50px; z-index: 3; background: rgba(255,255,255,0.85);">
            
            <!-- ลายเซ็น -->
            <div style="display:flex; justify-content:space-between; margin-bottom: 12px;">
                <div style="text-align:center; width:45%;">
                    <div style="border-bottom:1px dotted #333; width:70%; margin:0 auto 8px;"></div>
                    <div style="font-size:13px;">(${fmt(userFullName)})<br>ผู้สอน</div>
                </div>
                <div style="text-align:center; width:45%;">
                    <div style="border-bottom:1px dotted #333; width:70%; margin:0 auto 8px;"></div>
                    <div style="font-size:13px;">(.................................................)<br>หัวหน้าสาขาวิชา / ผู้รับรอง</div>
                </div>
            </div>

            <!-- ข้อความหมายเหตุบังคับ -->
            <div style="font-size: 11.5px; color: #333; border-top: 1.5px solid #1e3a5f; padding-top: 8px; line-height: 1.5; text-align: justify;">
                <strong>หมายเหตุ :</strong> แบบรายงานผลฉบับนี้เพื่อจัดเก็บข้อมูลการเรียนการสอนชั้นเรียนปกติและชั้นเรียนออนไลน์ของผู้สอนทุกท่านในแต่ละสัปดาห์ เพื่อประกอบการพิจารณาการเบิกจ่ายค่าตอบแทน โดยให้รายงานผลแยกเป็นแต่ละห้องเรียนตามตารางสอนที่ท่านรับผิดชอบ
            </div>
        </div>

    </div>`;
}