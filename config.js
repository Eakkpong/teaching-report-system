// config.js
const SUPABASE_URL = 'https://agrxvmhxlfwmlxnmotpn.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFncnh2bWh4bGZ3bWx4bm1vdHBuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA5MDA4MzYsImV4cCI6MjA5NjQ3NjgzNn0.1EXn-RML9DiBeQxjQBb8qL1ZyPQ0LlYyhoQIOHDDm74';

if (typeof supabase === 'undefined') {
    console.error("❌ ไม่พบไลบรารี Supabase! กรุณาตรวจสอบว่าใส่ <script src='...supabase-js@2'></script> ไว้ในไฟล์ HTML แล้ว");
}

const { createClient } = supabase;
const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
window.db = db;

let currentUser = null;

// ==========================================
// 1. Auth State Listener
// ==========================================
db.auth.onAuthStateChange((event, session) => {
    if (event === 'SIGNED_OUT' || !session) {
        // ยกเว้นหน้า login และ reset-password ไม่ต้องเด้งกลับ
        if (!window.location.pathname.includes('login.html') && !window.location.pathname.includes('reset-password.html')) {
            window.location.href = 'login.html';
        }
    }
});

// ==========================================
// 2. ฟังก์ชันตรวจสอบการล็อกอินหลัก
// ==========================================
async function requireLogin() {
    const { data: { session }, error: sessionError } = await db.auth.getSession();
    
    if (sessionError || !session) {
        if (!window.location.pathname.includes('login.html') && !window.location.pathname.includes('reset-password.html')) {
            window.location.href = 'login.html';
        }
        return null;
    }

    const { data: profile, error: profileError } = await db
        .from('profiles')
        .select('*')
        .eq('id', session.user.id)
        .single();

    if (profileError || !profile) {
        alert('ล็อกอินสำเร็จ แต่ไม่พบข้อมูลในตาราง profiles กรุณาติดต่อผู้ดูแลระบบ');
        await db.auth.signOut();
        return null;
    }

    const currentPage = window.location.pathname;
    
    // บังคับเปลี่ยนรหัสผ่านหากล็อกอินครั้งแรก
    if (profile.is_first_login) {
        if (!currentPage.includes('change-password.html')) {
            window.location.href = 'change-password.html';
            return null; 
        }
    } else {
        if (currentPage.includes('change-password.html')) {
            window.location.href = 'index.html';
        }
    }

    currentUser = {
        id: session.user.id,
        email: session.user.email,
        full_name: profile.full_name,
        role: profile.role,
        is_first_login: profile.is_first_login
    };
    
    window.currentUser = currentUser; 
    return currentUser;
}

async function logout() {
    await db.auth.signOut(); 
}

// ==========================================
// 3. UI Component & Modals (โครงสร้างเมนู Responsive)
// ==========================================
async function initPage(activeMenu, pageTitle) {
    const user = await requireLogin();
    if (!user) return null;
    renderLayout(activeMenu, pageTitle);
    return user;
}

function renderLayout(activeMenu, pageTitle) {
    const sidebar = document.getElementById('sidebar-container');
    if (sidebar) {
        sidebar.innerHTML = `
            <div class="sidebar-overlay" id="sidebarOverlay" onclick="toggleMobileMenu()"></div>
            
            <div class="sidebar" id="mainSidebar">
                <div class="sidebar-header">
                    <div class="logo-container">
                        <img src="https://agrxvmhxlfwmlxnmotpn.supabase.co/storage/v1/object/public/logo/logo.png" alt="Logo" class="sidebar-logo" crossorigin="anonymous">
                    </div>
                    <h2>ระบบรายงานการสอน</h2>
                    <p>วิทยาลัยชุมชนสมุทรสาคร</p>
                </div>
                
                <div class="sidebar-user">
                    <div class="user-name">${window.currentUser.full_name}</div>
                    <div class="user-role">${window.currentUser.role === 'admin' ? '<i class="fas fa-crown" style="color:gold;"></i> งานวิชาการ' : '<i class="fas fa-chalkboard-teacher"></i> อาจารย์'}</div>
                    
                    <div class="user-actions">
                        <button onclick="openChangePwdModal()" class="action-btn btn-pwd">
                            <i class="fas fa-key"></i> รหัสผ่าน
                        </button>
                        <button onclick="open2FAModal()" class="action-btn btn-2fa">
                            <i class="fas fa-shield-alt"></i> 2FA
                        </button>
                        <button onclick="logout()" class="action-btn btn-logout">
                            <i class="fas fa-sign-out-alt"></i> ออกจากระบบ
                        </button>
                    </div>
                </div>

                <nav class="sidebar-nav">
                    <a href="index.html" class="nav-item ${activeMenu === 'home' ? 'active' : ''}">
                        <i class="fas fa-th-large icon-home"></i><span>หน้าแรก</span>
                    </a>
                    <a href="subjects.html" class="nav-item ${activeMenu === 'subjects' ? 'active' : ''}">
                        <i class="fas fa-book icon-subject"></i><span>รายวิชาของฉัน</span>
                    </a>
                    <a href="reports.html" class="nav-item ${activeMenu === 'reports' ? 'active' : ''}">
                        <i class="fas fa-file-alt icon-report"></i><span>รายงานของฉัน</span>
                    </a>
                    <a href="makeup.html" class="nav-item ${activeMenu === 'makeup' ? 'active' : ''}">
                        <i class="fas fa-calendar-plus icon-makeup"></i><span>ขอสอนชดเชย</span>
                    </a>
                    <a href="admin.html" class="nav-item ${activeMenu === 'admin' ? 'active' : ''}" style="display:${window.currentUser.role === 'admin' ? 'flex' : 'none'};">
                        <i class="fas fa-cogs icon-admin"></i><span>บริหารจัดการระบบ</span>
                    </a>
                </nav>
            </div>
        `;
    }

    const topbar = document.getElementById('topbar-container');
    if (topbar) {
        const todayStr = new Date().toLocaleDateString('th-TH', { dateStyle: 'full' });
        topbar.innerHTML = `
            <div class="top-bar">
                <div style="display: flex; align-items: center; gap: 15px;">
                    <button class="mobile-menu-btn" onclick="toggleMobileMenu()">
                        <i class="fas fa-bars"></i>
                    </button>
                    <div class="page-title">${pageTitle}</div>
                </div>
                <div class="topbar-date" style="font-size:13px; color:#666;">${todayStr}</div>
            </div>
        `;
    }

    if (!document.getElementById('globalChangePwdModal')) {
        const pwdModalHtml = `
            <div class="modal-overlay" id="globalChangePwdModal" style="z-index: 9999;">
                <div class="modal" style="max-width: 400px; padding: 0;">
                    <div class="modal-header">
                        <div class="modal-title" style="font-size: 18px;"><i class="fas fa-key"></i> เปลี่ยนรหัสผ่าน</div>
                        <button class="modal-close" onclick="closeChangePwdModal()">✕</button>
                    </div>
                    <div class="modal-body">
                        <div id="pwdAlertBox"></div>
                        <div class="form-group" style="margin-bottom: 15px;">
                            <label style="display: block; font-size: 14px; font-weight: 600; color: #444; margin-bottom: 8px;">รหัสผ่านใหม่</label>
                            <input type="password" id="gNewPwd" placeholder="อย่างน้อย 6 ตัวอักษร" style="width: 100%; padding: 10px; border: 2px solid #e0e0e0; border-radius: 8px; outline: none; font-family: 'Sarabun', sans-serif;">
                        </div>
                        <div class="form-group">
                            <label style="display: block; font-size: 14px; font-weight: 600; color: #444; margin-bottom: 8px;">ยืนยันรหัสผ่านใหม่</label>
                            <input type="password" id="gConfirmPwd" placeholder="กรอกรหัสผ่านอีกครั้ง" style="width: 100%; padding: 10px; border: 2px solid #e0e0e0; border-radius: 8px; outline: none; font-family: 'Sarabun', sans-serif;">
                        </div>
                    </div>
                    <div class="modal-footer" style="padding-top: 15px; border-top: 1px solid #eee; display: flex; justify-content: flex-end; gap: 10px;">
                        <button class="btn btn-secondary" onclick="closeChangePwdModal()">ยกเลิก</button>
                        <button class="btn btn-success" id="gPwdSaveBtn" onclick="saveNewPassword()">บันทึกรหัสผ่าน</button>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', pwdModalHtml);
    }

    if (!document.getElementById('global2FAModal')) {
        const mfaHtml = `
            <div class="modal-overlay" id="global2FAModal" style="z-index: 9999;">
                <div class="modal" style="max-width: 400px; padding: 0; text-align: center;">
                    <div class="modal-header">
                        <div class="modal-title" style="font-size: 18px;"><i class="fas fa-shield-alt"></i> การยืนยันตัวตน 2 ขั้น (2FA)</div>
                        <button class="modal-close" onclick="close2FAModal()">✕</button>
                    </div>
                    <div class="modal-body" id="mfaBody">
                        <div class="loading"><div class="spinner"></div>กำลังโหลดข้อมูล...</div>
                    </div>
                </div>
            </div>
        `;
        document.body.insertAdjacentHTML('beforeend', mfaHtml);
    }
}
window.initPage = initPage;

// 🌟 ฟังก์ชันเปิด/ปิดเมนูแฮมเบอร์เกอร์บนมือถือ
window.toggleMobileMenu = () => {
    const sidebar = document.getElementById('mainSidebar');
    const overlay = document.getElementById('sidebarOverlay');
    if (sidebar && overlay) {
        sidebar.classList.toggle('active');
        overlay.classList.toggle('active');
    }
};

// ==========================================
// 4. ฟังก์ชันจัดการเปลี่ยนรหัสผ่าน
// ==========================================
window.openChangePwdModal = () => {
    document.getElementById('gNewPwd').value = '';
    document.getElementById('gConfirmPwd').value = '';
    document.getElementById('pwdAlertBox').innerHTML = '';
    document.getElementById('globalChangePwdModal').classList.add('show');
};

window.closeChangePwdModal = () => {
    document.getElementById('globalChangePwdModal').classList.remove('show');
};

window.saveNewPassword = async () => {
    const newPwd = document.getElementById('gNewPwd').value;
    const confirmPwd = document.getElementById('gConfirmPwd').value;
    const alertBox = document.getElementById('pwdAlertBox');
    const btn = document.getElementById('gPwdSaveBtn');

    if (newPwd.length < 6) {
        alertBox.innerHTML = '<div class="alert alert-danger" style="margin-bottom:15px;"><i class="fas fa-exclamation-circle"></i> รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร</div>'; 
        return;
    }
    if (newPwd !== confirmPwd) {
        alertBox.innerHTML = '<div class="alert alert-danger" style="margin-bottom:15px;"><i class="fas fa-exclamation-circle"></i> รหัสผ่านทั้งสองช่องไม่ตรงกัน</div>'; 
        return;
    }

    btn.disabled = true; 
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังบันทึก...';

    try {
        const { error } = await db.auth.updateUser({ password: newPwd });
        if (error) throw error;
        alertBox.innerHTML = '<div class="alert alert-success" style="margin-bottom:15px;"><i class="fas fa-check-circle"></i> เปลี่ยนรหัสผ่านสำเร็จ!</div>';
        setTimeout(() => { closeChangePwdModal(); }, 1500);
    } catch (err) {
        alertBox.innerHTML = '<div class="alert alert-danger" style="margin-bottom:15px;"><i class="fas fa-exclamation-circle"></i> ข้อผิดพลาด: ' + err.message + '</div>';
    } finally {
        btn.disabled = false; 
        btn.innerHTML = 'บันทึกรหัสผ่าน';
    }
};

// ==========================================
// 5. ฟังก์ชันจัดการ 2FA (MFA)
// ==========================================
let currentMfaFactorId = null;

window.open2FAModal = async () => {
    document.getElementById('global2FAModal').classList.add('show');
    const mfaBody = document.getElementById('mfaBody');
    mfaBody.innerHTML = '<div class="loading"><div class="spinner"></div>กำลังตรวจสอบสถานะ...</div>';

    try {
        const { data: factors } = await db.auth.mfa.listFactors();
        const has2FA = factors && factors.totp && factors.totp.length > 0 && factors.totp[0].status === 'verified';

        if (has2FA) {
            currentMfaFactorId = factors.totp[0].id;
            mfaBody.innerHTML = `
                <div style="padding: 20px 0;">
                    <div style="font-size: 50px; color: #27ae60; margin-bottom: 10px;"><i class="fas fa-check-circle"></i></div>
                    <h3 style="color: #27ae60; margin-bottom: 10px;">เปิดใช้งาน 2FA แล้ว</h3>
                    <p style="font-size: 14px; color: #666; margin-bottom: 20px;">บัญชีของคุณได้รับการปกป้องด้วยการยืนยันตัวตน 2 ขั้นตอนเรียบร้อยแล้ว</p>
                    <button class="btn btn-danger" onclick="disable2FA()">ปิดการใช้งาน 2FA</button>
                </div>
            `;
        } else {
            const { data: enrollData, error: enrollError } = await db.auth.mfa.enroll({ factorType: 'totp' });
            if (enrollError) throw enrollError;

            currentMfaFactorId = enrollData.id;
            const qrUri = enrollData.totp.uri;
            const qrImageUrl = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=' + encodeURIComponent(qrUri);

            mfaBody.innerHTML = `
                <div style="padding: 10px 0;">
                    <p style="font-size: 14px; color: #444; margin-bottom: 15px; text-align: left;">
                        1. โหลดแอป <b>Google Authenticator</b> หรือ <b>Authy</b><br>
                        2. สแกน QR Code ด้านล่างนี้<br>
                        3. นำรหัส 6 หลักมากรอกเพื่อยืนยัน
                    </p>
                    <img src="${qrImageUrl}" style="border: 2px solid #eee; border-radius: 10px; margin-bottom: 15px; padding: 10px; background: white; max-width: 200px;">
                    
                    <div id="mfaAlertBox"></div>
                    <input type="text" id="mfaVerifyCode" placeholder="รหัส 6 หลัก" maxlength="6" style="width: 100%; padding: 12px; border: 2px solid #e0e0e0; border-radius: 8px; text-align: center; font-size: 18px; letter-spacing: 5px; margin-bottom: 15px; font-family: monospace;">
                    <button class="btn btn-success" id="mfaVerifyBtn" onclick="verifyAndEnable2FA()" style="width: 100%;">ยืนยันและเปิดใช้งาน</button>
                </div>
            `;
        }
    } catch (err) {
        mfaBody.innerHTML = '<div class="alert alert-danger"><i class="fas fa-exclamation-circle"></i> ข้อผิดพลาด: ' + err.message + '</div>';
    }
};

window.close2FAModal = () => { 
    document.getElementById('global2FAModal').classList.remove('show'); 
};

window.verifyAndEnable2FA = async () => {
    const code = document.getElementById('mfaVerifyCode').value;
    const btn = document.getElementById('mfaVerifyBtn');
    const alertBox = document.getElementById('mfaAlertBox');

    if (code.length !== 6) { 
        alertBox.innerHTML = '<div class="alert alert-danger" style="margin-bottom:10px;"><i class="fas fa-exclamation-circle"></i> กรุณากรอกรหัส 6 หลักให้ครบถ้วน</div>'; 
        return; 
    }

    btn.disabled = true; 
    btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังตรวจสอบ...';
    
    try {
        const { data: challenge, error: challengeErr } = await db.auth.mfa.challenge({ factorId: currentMfaFactorId });
        if (challengeErr) throw challengeErr;

        const { error: verifyErr } = await db.auth.mfa.verify({ factorId: currentMfaFactorId, challengeId: challenge.id, code: code });
        if (verifyErr) throw verifyErr;

        alertBox.innerHTML = '<div class="alert alert-success" style="margin-bottom:10px;"><i class="fas fa-check-circle"></i> เปิดใช้งาน 2FA สำเร็จ!</div>';
        setTimeout(() => { open2FAModal(); }, 1500); 

    } catch (err) {
        alertBox.innerHTML = '<div class="alert alert-danger" style="margin-bottom:10px;"><i class="fas fa-exclamation-circle"></i> รหัสไม่ถูกต้อง ลองใหม่อีกครั้ง</div>';
        btn.disabled = false; 
        btn.innerHTML = 'ยืนยันและเปิดใช้งาน';
    }
};

window.disable2FA = async () => {
    if (!confirm('คุณแน่ใจหรือไม่ที่จะปิดการใช้งาน 2FA? ระบบจะปลอดภัยน้อยลง')) return;
    try {
        const { error } = await db.auth.mfa.unenroll({ factorId: currentMfaFactorId });
        if (error) throw error;
        alert('ปิดการใช้งาน 2FA เรียบร้อยแล้ว');
        open2FAModal(); 
    } catch (err) {
        alert('เกิดข้อผิดพลาด: ' + err.message);
    }
};