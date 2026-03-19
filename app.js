// هذا هو الكائن الذي يخزن جميع بيانات التطبيق في الذاكرة
const app = {
    tasks: [],      // قائمة المهام
    habits: [],     // قائمة العادات
    favorites: [],  // قائمة المفضلة
    resources: [],  // قائمة الموارد التعليمية
    theme: 'light', // الوضع الحالي (فاتح/غامق)
    editingTaskId: null // معرّف المهمة قيد التعديل
};

// ================الثوابت 
// أسماء أيام الأسبوع بالعربي (تبدأ من الأحد)
const dayNames = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

// أسماء أيام الأسبوع المختصرة (حرف واحد)
const dayShort = ['أ', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];

// دالة للحصول على تاريخ بداية الأسبوع الحالي (الأحد)
function getWeekStart() {
    const now = new Date();
    const diff = now.getDate() - now.getDay();
    return new Date(now.getFullYear(), now.getMonth(), diff).toISOString().split('T')[0];
}

//  ===============التهيئة الأولية 
// دالة التهيئة: تُشغّل عند تحميل الصفحة
window.addEventListener('DOMContentLoaded', () => {
    loadData();                        // تحميل البيانات المحفوظة من localStorage
    applyTheme();                      // تطبيق الوضع المحفوظ (فاتح/غامق)
    // رسم جميع الأقسام بالبيانات المحملة
    loadResources();  // تحميل الموارد من JSON
    renderDashboard(); // رسم لوحة المعلومات
    renderTasks();     // رسم المهام
    renderHabits();    // رسم العادات
    // إضافة حدث على زر الهامبرغر (قائمة الموبايل)
    document.getElementById('hamburger').addEventListener('click', () => {
        // تفعيل/إيقاف عرض قائمة التنقل
        document.getElementById('navLinks').classList.toggle('show');
    });
});

// ==============التنقل بين الأقسام 
// دالة عرض القسم المطلوب
function showSection(event, sectionId) {
    // إخفاء جميع الأقسام
    document.querySelectorAll('section').forEach(s => s.classList.remove('active'));
    
    // إظهار القسم المختار فقط
    document.getElementById(sectionId).classList.add('active');

    // إزالة الحالة النشطة من جميع روابط التنقل
    document.querySelectorAll('.nav-link').forEach(a => a.classList.remove('active'));
    
    // تفعيل الرابط الحالي
    event.target.classList.add('active');

    // إغلاق قائمة الموبايل بعد اختيار قسم
    document.getElementById('navLinks').classList.remove('show');
}

// ============  التحقق من صحة النماذج 
// دالة التحقق من صحة نموذج المهمة
function validateTaskForm() {
    const errors = [];
    
    // الحصول على قيم الحقول
    const title = document.getElementById('taskTitle').value.trim();
    const date = document.getElementById('taskDate').value;
    if (!title) {                           // التحقق من أن العنوان موجود
        errors.push('العنوان مطلوب');
    } else if (title.length < 3) {          // التحقق من أن العنوان لا يقل عن 3 أحرف
        errors.push('العنوان يجب أن يكون 3 أحرف على الأقل');
    }
    if (!date) {                             // التحقق من أن التاريخ موجود
        errors.push('تاريخ الاستحقاق مطلوب');
    }
    showValidationErrors(errors);            // عرض رسائل الخطأ
    return errors.length === 0;              // إرجاع true إذا لم تكن هناك أخطاء، وfalse إذا كانت هناك أخطاء
}

// دالة عرض رسائل الخطأ
function showValidationErrors(errors) {
    const errorEl = document.getElementById('taskFormErrors');
    
    // إذا كانت هناك أخطاء
    if (errors.length > 0) {
        errorEl.style.display = 'block';
        errorEl.innerHTML = errors.map(e => `<div>❌ ${e}</div>`).join('');// عرض كل رسالة خطأ مع أيقونة
    } else {
        errorEl.style.display = 'none';// إخفاء رسائل الخطأ إذا لم تكن هناك أخطاء
        errorEl.innerHTML = '';
    }
}

// دالة رسم لوحة المعلومات
function renderDashboard() {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const twoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);

    const soon = app.tasks.filter(t => {
        const d = new Date(t.dueDate);
        return !t.completed && d >= now && d <= twoDays;
    }).length;

    const overdue = app.tasks.filter(t => {
        const d = new Date(t.dueDate);
        return !t.completed && d < now && t.dueDate !== todayStr;
    }).length;

    const completed = app.tasks.filter(t => t.completed).length;
    const total = app.tasks.length;
    const progress = total > 0 ? Math.round(completed / total * 100) : 0;

    document.getElementById('soonCount').textContent = soon;
    document.getElementById('completedCount').textContent = total > 0 ? `${completed}/${total}` : '0/0';
    document.getElementById('progressFill').style.width = progress + '%';
    document.getElementById('progressText').textContent = progress + '%';

    // متوسط تحقيق العادات
    const habitsAvg = app.habits.length > 0
        ? Math.round(app.habits.reduce((s, h) => s + h.progress.filter(p => p).length, 0) / app.habits.length)
        : 0;
    document.getElementById('habitsAvg').textContent = habitsAvg;

    // عرض المهام المتأخرة في لوحة المعلومات
    const overdueEl = document.getElementById('overdueCount');
    if (overdueEl) overdueEl.textContent = overdue;

    // مهام اليوم
    const todayTasks = app.tasks.filter(t => t.dueDate === todayStr);
    document.getElementById('todayList').innerHTML = todayTasks.length > 0
        ? todayTasks.map(t => `
            <div style="padding: 0.75rem; margin-bottom: 0.5rem; background: var(--light); border-right: 3px solid ${getPriorityColor(t.priority)}; border-radius: 4px; display:flex; justify-content:space-between; align-items:center;">
                <strong style="text-decoration:${t.completed ? 'line-through' : 'none'}; opacity:${t.completed ? 0.5 : 1}">${t.title}</strong>
                <span style="font-size:0.8rem; color:var(--gray);">${getPriorityLabel(t.priority)}</span>
            </div>
        `).join('')
        : '<p style="color: var(--gray);">لا توجد مهام اليوم 🎉</p>';
}

// ============  إدارة المهام 
// دالة إضافة مهمة جديدة أو تعديل مهمة موجودة
function addTask() {
    // التحقق من صحة البيانات
    if (!validateTaskForm()) return;

    // الحصول على قيم الحقول
    const title = document.getElementById('taskTitle').value;
    const desc = document.getElementById('taskDesc').value;
    const date = document.getElementById('taskDate').value;
    const priority = document.getElementById('taskPriority').value;
    const cat = document.getElementById('taskCategory').value;

    // إذا كان لدينا معرّف مهمة قيد التعديل (تعديل مهمة موجودة)
    if (app.editingTaskId) {
        // البحث عن المهمة
        const task = app.tasks.find(t => t.id === app.editingTaskId);
        if (task) {
            // تحديث بيانات المهمة
            task.title = title;
            task.desc = desc;
            task.dueDate = date;
            task.priority = priority;
            task.cat = cat;
        }
        // إعادة تعيين معرّف المهمة
        app.editingTaskId = null;
        // تغيير نص الزر إلى "إضافة المهمة"
        document.querySelector('button[onclick="addTask()"]').textContent = '➕ إضافة المهمة';
    } else {
        // إضافة مهمة جديدة
        app.tasks.push({
            id: Date.now(),        // معرّف فريد بناءً على الوقت الحالي
            title,
            desc,
            dueDate: date,
            priority,
            cat,
            completed: false       // المهمة الجديدة غير مكتملة في البداية
        });
    }

    // حفظ البيانات
    saveData();
    
    // مسح النموذج
    clearTaskForm();
    
    // تحديث العرض
    renderTasks();
    renderDashboard();

    // رسالة نجاح
    showToast(app.editingTaskId ? '✅ تم تعديل المهمة' : '✅ تمت إضافة المهمة بنجاح');
}

// دالة مسح نموذج المهمة
function clearTaskForm() {
    // مسح جميع حقول النموذج
    document.getElementById('taskTitle').value = '';
    document.getElementById('taskDesc').value = '';
    document.getElementById('taskDate').value = '';
    document.getElementById('taskCategory').value = '';
    
    // إخفاء رسائل الخطأ
    document.getElementById('taskFormErrors').innerHTML = '';
    document.getElementById('taskFormErrors').style.display = 'none';
}

// دالة تعديل مهمة موجودة
function editTask(id) {
    // البحث عن المهمة بناءً على المعرّف
    const task = app.tasks.find(t => t.id === id);
    if (!task) return;

    // حفظ معرّف المهمة قيد التعديل
    app.editingTaskId = id;
    
    // ملء النموذج بقيم المهمة الحالية
    document.getElementById('taskTitle').value = task.title;
    document.getElementById('taskDesc').value = task.desc;
    document.getElementById('taskDate').value = task.dueDate;
    document.getElementById('taskPriority').value = task.priority;
    document.getElementById('taskCategory').value = task.cat;

    // تغيير نص الزر إلى "حفظ التعديلات"
    document.querySelector('button[onclick="addTask()"]').innerHTML = '💾 حفظ التعديلات';
    
    // التركيز على حقل العنوان
    document.getElementById('taskTitle').focus();
    
    // الانتقال إلى أعلى الصفحة
    window.scrollTo(0, 0);
}

// دالة رسم قائمة المهام
function renderTasks() {
    // الحصول على قيم المرشحات
    const filter = document.getElementById('filterStatus').value;
    const catFilter = document.getElementById('filterCat').value;
    const sort = document.getElementById('sortBy').value;

    // تصفية المهام حسب الحالة (مكتملة/نشطة/الكل)
    let filtered = app.tasks.filter(t => {
        if (filter === 'active') return !t.completed;
        if (filter === 'completed') return t.completed;
        return true;
    }).filter(t => !catFilter || t.cat === catFilter);

    // ترتيب المهام
    if (sort === 'priority') {
        // الترتيب حسب الأولوية (عالية → متوسطة → منخفضة)
        const order = { high: 0, medium: 1, low: 2 };
        filtered.sort((a, b) => order[a.priority] - order[b.priority]);
    } else {
        // الترتيب حسب التاريخ (الأقرب أولاً)
        filtered.sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    }

    // عرض المهام في جدول
    document.getElementById('tasksList').innerHTML = filtered.length > 0
        ? `<table>
            <thead><tr><th>العنوان</th><th>التاريخ</th><th>الأولوية</th><th>الفئة</th><th>الإجراءات</th></tr></thead>
            <tbody>
                ${filtered.map(t => `
                    <tr style="opacity: ${t.completed ? 0.5 : 1}; text-decoration: ${t.completed ? 'line-through' : 'none'};">
                        <td><strong>${t.title}</strong></td>
                        <td>${new Date(t.dueDate).toLocaleDateString('ar-EG')}</td>
                        <td><span style="background: ${getPriorityColor(t.priority)}; color: white; padding: 0.25rem 0.75rem; border-radius: 20px;">${getPriorityLabel(t.priority)}</span></td>
                        <td>${t.cat || '-'}</td>
                        <td>
                            <div class="actions">
                                <!-- زر إكمال/إعادة فتح -->
                                <button class="btn-sm btn-success" onclick="toggleTask(${t.id})" title="${t.completed ? 'إعادة فتح' : 'إكمال'}"><i class="fas fa-${t.completed ? 'undo' : 'check'}"></i></button>
                                <!-- زر تعديل -->
                                <button class="btn-sm btn-warning" onclick="editTask(${t.id})" title="تعديل"><i class="fas fa-edit"></i></button>
                                <!-- زر حذف -->
                                <button class="btn-sm btn-danger" onclick="deleteTask(${t.id})" title="حذف"><i class="fas fa-trash"></i></button>
                            </div>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>`
        : '<p style="text-align: center; color: var(--gray); padding: 2rem;">لا توجد مهام</p>';
}

// دالة تبديل حالة المهمة (مكتملة/نشطة)
function toggleTask(id) {
    // البحث عن المهمة
    const t = app.tasks.find(x => x.id === id);
    if (t) {
        // تبديل حالة الإكمال
        t.completed = !t.completed;
        
        // حفظ البيانات
        saveData();
        
        // تحديث العرض
        renderTasks();
        renderDashboard();
    }
}

// دالة حذف مهمة
function deleteTask(id) {
    // طلب تأكيد من المستخدم
    if (confirm('حذف المهمة؟')) {
        // حذف المهمة من القائمة
        app.tasks = app.tasks.filter(t => t.id !== id);
        
        // إذا كانت هذه المهمة قيد التعديل، إلغاء التعديل
        if (app.editingTaskId === id) {
            app.editingTaskId = null;
            clearTaskForm();
        }
        
        // حفظ البيانات
        saveData();
        
        // تحديث العرض
        renderTasks();
        renderDashboard();
    }
}

// دالة إضافة مهمة سريعة اليوم
function addQuickTask() {
    // الحصول على العنوان المدخل
    const title = document.getElementById('quickTitle').value.trim();
    
    // التحقق من أن العنوان موجود
    if (!title) {
        alert('أدخل العنوان');
        return;
    }
    
    // الحصول على تاريخ اليوم
    const today = new Date().toISOString().split('T')[0];
    
    // إضافة المهمة اليوم تلقائياً
    app.tasks.push({
        id: Date.now(),
        title,
        dueDate: today,
        priority: 'medium',  // الأولوية الافتراضية
        desc: '',
        cat: '',
        completed: false
    });
    
    // حفظ البيانات
    saveData();
    
    // مسح حقل الإدخال
    document.getElementById('quickTitle').value = '';
    
    // تحديث لوحة المعلومات
    renderDashboard();
}

// ============  تتبع العادات 
// دالة إضافة عادة جديدة
function addHabit() {
    // الحصول على قيم الحقول
    const name = document.getElementById('habitName').value.trim();
    const goal = parseInt(document.getElementById('habitGoal').value);

    // التحقق من أن الاسم موجود
    if (!name) {
        alert('أدخل اسم العادة');
        return;
    }
    
    // التحقق من أن الهدف محدد
    if (!goal) {
        alert('حدد الهدف الأسبوعي');
        return;
    }

    // إضافة العادة الجديدة
    app.habits.push({
        id: Date.now(),
        name,
        goal,
        weekStart: getWeekStart(),          // تاريخ بداية الأسبوع الحالي
        progress: Array(7).fill(false)      // 7 أيام كلها غير مكتملة في البداية
    });

    // حفظ البيانات
    saveData();
    
    // مسح النموذج
    document.getElementById('habitName').value = '';
    document.getElementById('habitGoal').value = '';
    
    // تحديث العرض
    renderHabits();
    renderDashboard();
}

// دالة رسم قائمة العادات
function renderHabits() {
    // التحقق من بداية أسبوع جديد وتصفير التقدم إذا لزم
    const currentWeekStart = getWeekStart();
    let weekChanged = false;
    app.habits.forEach(h => {
        if (!h.weekStart || h.weekStart !== currentWeekStart) {
            h.weekStart = currentWeekStart;
            h.progress = Array(7).fill(false);
            weekChanged = true;
        }
    });
    if (weekChanged) saveData();

    // إذا لم تكن هناك عادات
    if (app.habits.length === 0) {
        document.getElementById('habitsList').innerHTML = '<p style="color: var(--gray); text-align: center; padding: 2rem;">لم تضف عادات بعد</p>';
        return;
    }

    // حساب أسماء أيام الأسبوع مع التواريخ
    const weekDates = Array.from({length: 7}, (_, i) => {
        const d = new Date(currentWeekStart);
        d.setDate(d.getDate() + i);
        return d.getDate(); // رقم اليوم في الشهر
    });

    // رسم بطاقة لكل عادة
    document.getElementById('habitsList').innerHTML = app.habits.map(h => {
        const done = h.progress.filter(p => p).length;
        const percent = Math.round((done / h.goal) * 100);
        const achieved = done >= h.goal;

        return `
            <div class="habit-card" style="border-right: 4px solid ${achieved ? 'var(--success)' : 'var(--primary)'};">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
                    <div>
                        <h4>${h.name} ${achieved ? '🏆' : ''}</h4>
                        <small style="color: var(--gray);">الهدف: ${h.goal} أيام | هذا الأسبوع</small>
                    </div>
                    <div style="text-align: center;">
                        <div style="font-size: 1.5rem; font-weight: bold; color: ${achieved ? 'var(--success)' : 'var(--primary)'};">${done}/${h.goal}</div>
                        <small>${percent}%</small>
                    </div>
                    <button class="btn-sm btn-danger" onclick="deleteHabit(${h.id})"><i class="fas fa-trash"></i></button>
                </div>
                <div class="habit-days">
                    ${h.progress.map((p, i) => `
                        <button class="day-btn ${p ? 'active' : ''}" onclick="toggleHabit(${h.id}, ${i})" title="${dayNames[i]}">
                            <div style="font-size:0.7rem;">${dayShort[i]}</div>
                            <div style="font-size:0.65rem; opacity:0.7;">${weekDates[i]}</div>
                        </button>
                    `).join('')}
                </div>
            </div>
        `;
    }).join('');

    // عرض ملخص الأسبوع
    const total = app.habits.length;
    const achieved = app.habits.filter(h => h.progress.filter(p => p).length >= h.goal).length;
    document.getElementById('weekSummary').textContent = `${achieved}/${total}`;
}

// دالة تبديل يوم من أيام العادة
function toggleHabit(id, day) {
    // البحث عن العادة
    const h = app.habits.find(x => x.id === id);
    if (h) {
        // تبديل حالة اليوم (مكتمل/غير مكتمل)
        h.progress[day] = !h.progress[day];
        
        // حفظ البيانات
        saveData();
        
        // تحديث العرض
        renderHabits();
        renderDashboard();
    }
}

// دالة حذف عادة
function deleteHabit(id) {
    // طلب تأكيد من المستخدم
    if (confirm('حذف العادة؟')) {
        // حذف العادة من القائمة
        app.habits = app.habits.filter(h => h.id !== id);
        
        // حفظ البيانات
        saveData();
        
        // تحديث العرض
        renderHabits();
        renderDashboard();
    }
}

// ============  الموارد التعليمية 
// دالة تحميل الموارد من ملف JSON
function loadResources() {
    // الحصول على عنصر القائمة
    const loadingEl = document.getElementById('resourcesList');
    
    // عرض رسالة التحميل
    if (loadingEl) {
        loadingEl.innerHTML = '<div style="text-align: center; padding: 2rem;"><i class="fas fa-spinner fa-spin"></i> جاري التحميل...</div>';
    }

    // تحميل الملف
    fetch('./resources.json')
        .then(response => {
            // التحقق من نجاح الطلب
            if (!response.ok) {
                throw new Error('فشل تحميل الموارد');
            }
            // تحويل النتيجة إلى JSON
            return response.json();
        })
        .then(data => {
            // حفظ البيانات
            app.resources = data;
            // رسم الموارد
            renderResources();
        })
        .catch(error => {
            // عرض رسالة الخطأ
            console.error('خطأ:', error);
            if (loadingEl) {
                loadingEl.innerHTML = `<div style="text-align: center; padding: 2rem; color: var(--danger);">
                    <i class="fas fa-exclamation-circle"></i> 
                    <p>عذراً، فشل تحميل الموارد</p>
                    <p style="font-size: 0.9rem; color: var(--gray); margin-top: 0.5rem;">تأكد من وجود ملف resources.json</p>
                </div>`;
            }
        });
}

// دالة رسم قائمة الموارد مع البحث والفلترة
function renderResources() {
    const search = document.getElementById('resourceSearch')?.value.toLowerCase() || '';
    const cat = document.getElementById('resourceCat')?.value || '';
    const favOnly = document.getElementById('favFilter')?.checked || false;

    let filtered = app.resources.filter(r => {
        const match = !search || r.title.toLowerCase().includes(search) || r.description.toLowerCase().includes(search);
        const catMatch = !cat || r.category === cat;
        const favMatch = !favOnly || app.favorites.includes(r.id);
        return match && catMatch && favMatch;
    });

    const resourcesList = document.getElementById('resourcesList');
    if (!resourcesList) return;

    resourcesList.innerHTML = filtered.length > 0
        ? filtered.map(r => `
            <div class="resource-item">
                <div class="resource-content">
                    <div style="font-weight: 600; margin-bottom: 0.5rem;">${r.title}</div>
                    <div class="resource-category">${r.category}</div>
                    <p style="margin: 0.5rem 0; color: var(--gray); font-size: 0.9rem;">${r.description}</p>
                    <a href="${r.link}" target="_blank" style="color: var(--primary); text-decoration: none;">
                        <i class="fas fa-external-link-alt"></i> الرابط
                    </a>
                </div>
                <button class="star-btn ${app.favorites.includes(r.id) ? 'favorited' : ''}" onclick="toggleFav(${r.id})" title="إضافة للمفضلة">
                    <i class="fas fa-star"></i>
                </button>
            </div>
        `).join('')
        : '<p style="text-align: center; color: var(--gray); padding: 2rem;">لا توجد موارد تطابق البحث</p>';
}

// دالة إضافة/إزالة مورد من المفضلة
function toggleFav(id) {
    // البحث عن المورد في قائمة المفضلة
    const idx = app.favorites.indexOf(id);
    
    if (idx > -1) {
        // إزالة من المفضلة
        app.favorites.splice(idx, 1);
    } else {
        // إضافة إلى المفضلة
        app.favorites.push(id);
    }
    
    // حفظ البيانات
    saveData();
    
    // تحديث العرض
    renderResources();
}

// ============  الإعدادات 
// دالة تبديل الوضع الليلي
function toggleDarkMode() {
    // تحديث الوضع في الكائن
    app.theme = document.getElementById('darkToggle').checked ? 'dark' : 'light';
    
    // حفظ البيانات
    saveData();
    
    // تطبيق الوضع الجديد
    applyTheme();
}

// دالة تطبيق الوضع المحفوظ
function applyTheme() {
    // إذا كان الوضع الليلي
    if (app.theme === 'dark') {
        // إضافة class dark-mode للـ body
        document.body.classList.add('dark-mode');
        // تفعيل checkbox الليل
        document.getElementById('darkToggle').checked = true;
    } else {
        // إزالة class dark-mode من الـ body
        document.body.classList.remove('dark-mode');
        // إيقاف تفعيل checkbox الليل
        document.getElementById('darkToggle').checked = false;
    }
}

// دالة إعادة تعيين جميع البيانات
function resetData() {
    // طلب تأكيد من المستخدم
    if (confirm('حذف جميع البيانات؟ لا يمكن التراجع عن هذا الإجراء!')) {
        // مسح جميع البيانات
        app.tasks = [];
        app.habits = [];
        app.favorites = [];
        
        // حفظ البيانات (حذفها)
        saveData();
        
        // تحديث العرض
        renderDashboard();
        renderTasks();
        renderHabits();
        
        // إظهار رسالة تأكيد
        alert('✓ تم حذف جميع البيانات بنجاح');
    }
}

// ============ التخزين المحلي 
// دالة حفظ البيانات في localStorage
function saveData() {
    // تحويل البيانات إلى JSON وحفظها
    localStorage.setItem('studybuddy', JSON.stringify(app));
}

// دالة تحميل البيانات من localStorage
function loadData() {
    // الحصول على البيانات المحفوظة
    const saved = localStorage.getItem('studybuddy');
    
    // إذا كانت هناك بيانات محفوظة
    if (saved) {
        // تحويل البيانات من JSON إلى كائن
        const data = JSON.parse(saved);
        
        // تحميل البيانات (مع قيم افتراضية إذا لم تكن موجودة)
        app.tasks = data.tasks || [];
        app.habits = data.habits || [];
        app.favorites = data.favorites || [];
        app.theme = data.theme || 'light';
    }
}

// ============  دوال مساعدة 
// دالة إظهار رسالة نجاح مؤقتة (Toast)
function showToast(msg) {
    let toast = document.getElementById('toast');
    if (!toast) {
        toast = document.createElement('div');
        toast.id = 'toast';
        document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 2500);
}
// دالة الحصول على لون الأولوية
function getPriorityColor(p) {
    // إرجاع اللون حسب مستوى الأولوية
    return p === 'high' ? '#ef4444' : p === 'medium' ? '#f59e0b' : '#10b981';
    // عالية = أحمر، متوسطة = برتقالي، منخفضة = أخضر
}

// دالة الحصول على نص الأولوية بالعربي
function getPriorityLabel(p) {
    // إرجاع النص بالعربي حسب مستوى الأولوية
    return p === 'high' ? 'عالية' : p === 'medium' ? 'متوسطة' : 'منخفضة';
}