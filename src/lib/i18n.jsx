import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

const en = {
    'app.name': 'Wahid Auto Rent',
    'app.place': 'Bazoul · Taher · Jijel',
    'app.offline': 'Could not load the data. Check the internet connection.',
    'app.notFound': 'This page does not exist.',

    'nav.today': 'Today', 'nav.rentals': 'Rentals', 'nav.cars': 'Cars', 'nav.customers': 'Customers', 'nav.stats': 'Stats', 'nav.settings': 'Settings',

    'count.out': 'out', 'count.in': 'in the yard', 'count.late': 'late',
    'sec.late': 'Late returns', 'sec.dueSoon': 'Coming back today & tomorrow', 'sec.pickedToday': 'Out today', 'sec.bookings': 'Bookings, next 3 days',
    'sec.owed': 'Money still owed', 'sec.alerts': 'Papers & service', 'sec.keys': 'Key board',
    'late.wasDue': 'Was due {date}, {time}', 'late.days': '{n} days late', 'late.hours': '{n} h late',
    'due.back': 'Back {date}, {time}', 'due.backShort': 'back {date} {time}',
    'tag.late': 'late', 'tag.back': 'back {date}', 'day.today': 'today',

    'act.call': 'Call', 'act.whatsapp': 'WhatsApp', 'act.return': 'Return', 'act.newContract': 'New contract', 'act.save': 'Save', 'act.cancel': 'Cancel',
    'act.edit': 'Edit', 'act.print': 'Print', 'act.undoReturn': 'Undo return', 'act.extend': 'Extend', 'act.cancelContract': 'Cancel contract',
    'act.restore': 'Restore', 'act.addPayment': 'Add payment', 'act.delete': 'Delete', 'act.deleteForever': 'Delete for good', 'act.add': 'Add',
    'act.startContract': 'Start contract', 'act.merge': 'Merge', 'act.change': 'Change', 'act.seeAll': 'See all', 'act.reopen': 'Reopen',
    'act.done': 'Done', 'act.retry': 'Try again',

    'rstatus.out': 'Out', 'rstatus.late': 'Late', 'rstatus.returned': 'Returned', 'rstatus.owed': 'Owes money', 'rstatus.cancelled': 'Cancelled',
    'bstatus.Scheduled': 'Booked', 'bstatus.Completed': 'Contract made', 'bstatus.Cancelled': 'Cancelled', 'bstatus.No Show': 'No show',
    'cstate.in': 'In the yard', 'cstate.out': 'Out', 'cstate.late': 'Late', 'cstate.gone': 'Not in fleet',

    'money.total': 'Total', 'money.paid': 'Paid', 'money.owed': 'Still owed', 'money.paidSoFar': 'Paid so far', 'money.charges': 'Charges',
    'unit.km': 'km', 'unit.days': 'days',

    'tab.out': 'Out', 'tab.bookings': 'Bookings', 'tab.history': 'History',
    'rent.search': 'Name, phone, car or contract no.', 'rent.noneOut': 'No car is out right now.', 'rent.noneHistory': 'Nothing here.',
    'rent.notFound': 'Contract not found', 'rent.contractN': 'Contract {n}',
    'filter.all': 'All', 'filter.owed': 'Owes money', 'filter.returned': 'Returned', 'filter.cancelled': 'Cancelled',

    'book.new': 'New booking', 'book.edit': 'Edit booking', 'book.anyCar': 'Any car', 'book.time': 'Pickup time',
    'book.missed': '{n} booking(s) passed without a contract. Open Bookings to close them.', 'book.missedOne': 'Date passed',
    'book.none': 'No open bookings.', 'book.showAll': 'Show past bookings', 'book.onlyOpen': 'Only open bookings',
    'book.carOut': 'This car is out until {date}.', 'book.otherBooking': '{who} already booked this car on these days.',

    'form.newTitle': 'New contract', 'form.editTitle': 'Edit contract {n}', 'form.checkout': 'Check-out', 'form.fromBooking': 'From a booking',
    'form.car': 'Car', 'form.customer': 'Customer', 'form.dates': 'Dates', 'form.daysN': '{n} days', 'form.from': 'Pickup day', 'form.to': 'Return day',
    'form.pickupTime': 'Pickup time', 'form.pickupAuto': 'Set to the time you save, unless you change it', 'form.rate': 'Daily rate (DA)', 'form.rateDefault': 'Default rate',
    'form.carOut': 'Car at check-out', 'form.kmOut': 'Km out', 'form.allowed': 'Allowed', 'form.perDay': '{n} km a day', 'form.fuelOut': 'Fuel out · tap the bars',
    'form.body': 'Body · already on the car', 'form.payment': 'Payment', 'form.totalLine': '{n} days × {rate}', 'form.notes': 'Notes',
    'form.create': 'Create & print the contract', 'form.needName': 'Add the customer name',
    'form.busyUntil': 'out until {date}', 'form.clash': '{car} is already out with {who} until {date}. Pick other days or another car.',
    'form.bookingClash': '{who} has a booking for this car on {date}.',
    'cal.rented': 'out', 'cal.booked': 'booked',
    'pay.now': 'Paid now', 'pay.part': 'Part paid', 'pay.later': 'Pay later', 'pay.amount': 'Amount paid (DA)', 'pay.title': 'Add a payment', 'pay.owedNow': 'Still owed: {v}',

    'fuel.unset': 'not set',
    'dmg.none': 'No damage noted.', 'dmg.tap': 'Tap a panel on the drawing to note damage.', 'dmg.what': 'What is the damage?',
    'dmg.placeholder': 'scratch, dent, crack…', 'dmg.atOut': 'At check-out', 'dmg.new': 'New at return',

    'ret.title': 'Return the car', 'ret.editTitle': 'Edit the return', 'ret.confirm': 'Confirm return', 'ret.when': 'Returned on', 'ret.kmIn': 'Km now',
    'ret.kmOutWas': 'Out at {km} km', 'ret.kmLow': 'The km is lower than at check-out.', 'ret.fuelIn': 'Fuel now (was {out}/8 at check-out)',
    'ret.newDamage': 'New damage', 'ret.base': '{n} days × {rate}', 'ret.noKm': 'Enter the km to check the limit',
    'ret.kmLine': '{driven} km driven, {allowed} allowed', 'ret.extraKm': 'Extra km', 'ret.lateLine': '{h} h {m} min late (free up to {grace} h)',
    'ret.onTime': 'On time', 'ret.lateDays': '+{n} day(s)', 'ret.lateFee': 'Late days', 'ret.fuelLine': '{n} bar(s) missing × {price}',
    'ret.fuelOk': 'Fuel at the same level', 'ret.fuelFee': 'Fuel', 'ret.otherFee': 'Other charge', 'ret.otherNote': 'What is it for?',
    'ret.discount': 'Discount', 'ret.payNow': 'Paid now (DA)', 'ret.stillOwed': '{v} will stay owed',

    'tl.out': 'Out', 'tl.due': 'Due back', 'tl.back': 'Back', 'tl.noKm': 'km not noted', 'tl.fuel': 'fuel', 'tl.daysN': '{n} days · {km} km allowed',
    'tl.driven': '{n} km driven', 'tl.lateBy': '{h} h late',

    'ext.title': 'Extend the rental', 'ext.newEnd': 'New return day', 'ext.newTotal': '{n} days, new total {v}',
    'undo.title': 'Undo the return?', 'undo.text': 'The contract goes back to "out" and the car to "rented". What you entered at return (km, fuel, charges) is kept, so the next return starts filled in.',
    'cancel.title': 'Cancel this contract?', 'cancel.text': 'The car becomes free and the contract no longer counts in the stats. You can restore it later.',
    'delete.title': 'Delete for good?', 'delete.text': 'This contract and its history will be removed. This cannot be undone.',

    'hist.title': 'History', 'hist.created': 'Contract created', 'hist.paidN': 'paid {v}', 'hist.returned': 'Returned', 'hist.returnEdited': 'Return details changed',
    'hist.returnUndone': 'Return undone', 'hist.cancelled': 'Cancelled', 'hist.restored': 'Restored', 'hist.extended': 'Extended to {date}',
    'hist.payment': 'Payment {v}', 'hist.edited': 'Edited',
    'fld.end_date': 'return day', 'fld.start_date': 'pickup day', 'fld.daily_rate': 'rate', 'fld.car_id': 'car', 'fld.mileage_out': 'km out',
    'fld.paid_amount': 'payment', 'fld.pickup_time': 'pickup time', 'fld.fuel_out': 'fuel', 'fld.total_cost': 'total', 'fld.notes': 'notes', 'fld.damages_out': 'damage',

    'toast.saved': 'Saved', 'toast.created': 'Contract {n} created', 'toast.returned': 'Car returned', 'toast.undone': 'Return undone',
    'toast.cancelled': 'Contract cancelled', 'toast.restored': 'Contract restored', 'toast.extended': 'Rental extended', 'toast.paid': 'Payment added',
    'toast.error': 'That did not work. Check the connection and try again.', 'toast.uploadError': 'Upload failed. Try a smaller photo.',

    'cars.empty': 'No cars yet.', 'car.add': 'Add a car', 'car.unknown': 'Car removed', 'car.notFound': 'Car not found',
    'car.thisMonth': 'This month {v} · {d} days · {p}% busy', 'car.showGone': 'Show cars no longer in the fleet', 'car.hideGone': 'Hide cars no longer in the fleet',
    'car.info': 'Car', 'car.make': 'Make', 'car.model': 'Model', 'car.year': 'Year', 'car.color': 'Colour', 'car.plate': 'Plate', 'car.mileage': 'Km now',
    'car.gearbox': 'Gearbox', 'car.auto': 'Automatic', 'car.manual': 'Manual', 'car.fuel': 'Fuel', 'car.vin': 'Chassis no. (VIN)',
    'car.bought': 'Bought for (DA)', 'car.boughtHint': 'Only you see this', 'car.papers': 'Papers & service', 'car.insurance': 'Insurance until',
    'car.inspection': 'Inspection until', 'car.nextOil': 'Next oil change at (km)', 'car.body': 'Body damage', 'car.photos': 'Photos',
    'car.history': 'Rentals', 'car.retire': 'Take out of the fleet', 'car.retireText': 'The car disappears from the lists and the key board. Its rentals and stats stay.',
    'car.bringBack': 'Put back in the fleet', 'car.deleteText': 'This car has no rentals. It will be removed for good.',
    'car.daysBusy': '{d} days rented · {p}% busy', 'car.avgMonth': 'Average a month', 'car.avgProfit': 'profit {v} a month',
    'car.sinceStart': 'Profit since {date}', 'car.earnedSpent': 'earned {e} · spent {s}',
    'fuelType.Petrol': 'Petrol', 'fuelType.Diesel': 'Diesel', 'fuelType.Hybrid': 'Hybrid', 'fuelType.LPG': 'LPG',
    'alert.insurance': 'insurance ends in {n} days', 'alert.insuranceExpired': 'insurance ended {date}',
    'alert.inspection': 'inspection due in {n} days', 'alert.inspectionExpired': 'inspection ended {date}',
    'alert.oilSoon': 'oil change in {km} km', 'alert.oilOver': 'oil change overdue by {km} km',

    'exp.title': 'Costs', 'exp.add': 'Add a cost', 'exp.edit': 'Edit cost', 'exp.none': 'No costs noted yet. Add oil, repairs, insurance… to see real profit.',
    'exp.amount': 'Amount (DA)', 'exp.date': 'Date', 'exp.km': 'Km', 'exp.note': 'Note', 'exp.deleteTitle': 'Delete this cost?',
    'exp.oil': 'Oil change', 'exp.repair': 'Repair', 'exp.tyres': 'Tyres', 'exp.insurance': 'Insurance', 'exp.inspection': 'Inspection',
    'exp.wash': 'Wash', 'exp.parts': 'Parts', 'exp.other': 'Other',
    'upload.add': 'Add photos', 'upload.busy': 'Uploading…',

    'cust.add': 'Add a customer', 'cust.count': '{n} customers', 'cust.searchHint': 'Search name, phone or ID',
    'cust.new': 'New customer', 'cust.newOne': 'New customer', 'cust.existing': 'Known customer', 'cust.rentalsN': '{n} rentals',
    'cust.name': 'Full name', 'cust.phone': 'Phone', 'cust.idNo': 'ID / licence no.', 'cust.address': 'Address',
    'cust.unknown': 'No name', 'cust.noPhone': 'No phone', 'cust.blacklisted': 'Blacklisted', 'cust.blacklistLabel': 'Blacklist: warn me before renting to this customer',
    'cust.blacklistWarn': 'This customer is on your blacklist.', 'cust.none': 'No customer found.', 'cust.notFound': 'Customer not found',
    'cust.sort.recent': 'Recent', 'cust.sort.best': 'Best customers', 'cust.sort.owed': 'Owe money',
    'cust.dupTitle': '{n} possible duplicates', 'cust.maybeDup': 'Same person as {names}?', 'cust.merged': 'Customers merged',
    'cust.rentals': 'Rentals', 'cust.spent': 'Spent', 'cust.history': 'Rentals', 'cust.noRentals': 'No rentals yet.', 'cust.hasBooking': 'Has an open booking',
    'cust.idPhoto': 'ID / licence photo', 'cust.seeId': 'See ID', 'cust.uploadId': 'Upload ID photo', 'cust.replaceId': 'Replace', 'cust.idUploaded': 'Photo added. Save to keep it.',
    'cust.deleteText': 'This customer has no rentals. They will be removed for good.',
    'merge.title': 'Merge customers', 'merge.text': 'Pick the customer to keep. All rentals and bookings of {name} move to them, then {name} is removed.',
    'merge.confirm': 'Move {n} rental(s) from {from} to {to}, then remove {from}?',

    'stats.byMonth': 'By month', 'stats.perCarAll': 'Each car, all time', 'stats.earnedIn': 'Earned in {m}', 'stats.soFar': 'so far', 'stats.vsPrev': 'vs month before',
    'stats.profit': 'profit', 'stats.noCosts': 'no costs noted', 'stats.daysRented': 'days rented', 'stats.fleetBusy': 'fleet busy',
    'stats.perDay': '{v} per rented day', 'stats.spent': 'costs {v}', 'stats.chart': 'Earnings, last 6 months', 'stats.earned': 'earned', 'stats.spentLegend': 'costs',
    'stats.byCar': 'By car', 'stats.sort.earned': 'Earned', 'stats.sort.profit': 'Profit', 'stats.sort.days': 'Days',
    'stats.carLine': '{d} of {a} days rented ({p}%)', 'stats.perDayShort': '{v} / day', 'stats.spentShort': 'costs {v}', 'stats.profitShort': 'profit {v}',
    'stats.lifetimeHint': 'Averages since each car joined. Long rentals are spread over the months they ran.',
    'stats.monthsN': '{n} months', 'stats.avgEarned': 'Earned / month', 'stats.avgProfit': 'Profit / month', 'stats.totalEarned': 'Earned in total',
    'stats.totalSpent': 'Costs in total', 'stats.daysTotal': '{n} days rented in total',

    'set.language': 'Language', 'set.rules': 'Rental rules', 'set.dailyRate': 'Default daily rate (DA)', 'set.dailyRateHint': 'Filled in on every new contract',
    'set.kmPerDay': 'Km allowed per day', 'set.extraKm': 'Price per extra km (DA)', 'set.fuelBar': 'Price per fuel bar (DA)',
    'set.fuelBarHint': 'A full tank is 8 bars = {v}', 'set.grace': 'Free late time (hours)', 'set.graceHint': 'Later than this counts as a full extra day',
    'set.contractNote': 'These rules are printed on every contract.',


    'form.daysN_one': '1 day', 'late.days_one': '1 day late', 'ret.base_one': '1 day × {rate}', 'form.totalLine_one': '1 day × {rate}',
    'ext.newTotal_one': '1 day, new total {v}', 'tl.daysN_one': '1 day · {km} km allowed', 'cust.rentalsN_one': '1 rental', 'stats.monthsN_one': '1 month',
    'stats.daysTotal_one': '1 day rented in total', 'ret.lateDays_one': '+1 day', 'car.daysBusy_one': '1 day rented · {p}% busy',
    'print.both': 'Both copies', 'print.customer': 'Customer copy', 'print.agency': 'Agency copy', 'print.created': 'Contract saved. Print it for the customer to sign.',
};

const ar = {
    'app.name': 'واحد أوتو للكراء',
    'app.place': 'بازول · الطاهير · جيجل',
    'app.offline': 'ما قدرناش نجيبو المعلومات. تأكد من الأنترنت.',
    'app.notFound': 'هاذ الصفحة ما كايناش.',

    'nav.today': 'اليوم', 'nav.rentals': 'الكراءات', 'nav.cars': 'السيارات', 'nav.customers': 'الزبائن', 'nav.stats': 'الإحصائيات', 'nav.settings': 'الإعدادات',

    'count.out': 'خارج', 'count.in': 'في المعرض', 'count.late': 'متأخرة',
    'sec.late': 'تأخّرت في الإرجاع', 'sec.dueSoon': 'ترجع اليوم وغدوة', 'sec.pickedToday': 'خرجت اليوم', 'sec.bookings': 'الحجوزات، 3 أيام الجاية',
    'sec.owed': 'دراهم باقية', 'sec.alerts': 'الوثائق والصيانة', 'sec.keys': 'لوحة المفاتيح',
    'late.wasDue': 'كان لازم ترجع {date}، {time}', 'late.days': '{n} أيام تأخير', 'late.hours': '{n} سا تأخير',
    'due.back': 'ترجع {date}، {time}', 'due.backShort': 'ترجع {date} {time}',
    'tag.late': 'متأخرة', 'tag.back': 'ترجع {date}', 'day.today': 'اليوم',

    'act.call': 'اتصال', 'act.whatsapp': 'واتساب', 'act.return': 'إرجاع', 'act.newContract': 'عقد جديد', 'act.save': 'حفظ', 'act.cancel': 'إلغاء',
    'act.edit': 'تعديل', 'act.print': 'طباعة', 'act.undoReturn': 'إلغاء الإرجاع', 'act.extend': 'تمديد', 'act.cancelContract': 'إلغاء العقد',
    'act.restore': 'استرجاع', 'act.addPayment': 'إضافة دفعة', 'act.delete': 'حذف', 'act.deleteForever': 'حذف نهائي', 'act.add': 'إضافة',
    'act.startContract': 'بدا العقد', 'act.merge': 'دمج', 'act.change': 'تبديل', 'act.seeAll': 'الكل', 'act.reopen': 'إعادة فتح',
    'act.done': 'تم', 'act.retry': 'عاود',

    'rstatus.out': 'خارج', 'rstatus.late': 'متأخر', 'rstatus.returned': 'رجعت', 'rstatus.owed': 'باقي الدراهم', 'rstatus.cancelled': 'ملغى',
    'bstatus.Scheduled': 'محجوز', 'bstatus.Completed': 'تدار العقد', 'bstatus.Cancelled': 'ملغى', 'bstatus.No Show': 'ما جاش',
    'cstate.in': 'في المعرض', 'cstate.out': 'خارج', 'cstate.late': 'متأخرة', 'cstate.gone': 'خارج الأسطول',

    'money.total': 'المجموع', 'money.paid': 'مدفوع', 'money.owed': 'باقي', 'money.paidSoFar': 'تخلّص لحد الآن', 'money.charges': 'الحساب',
    'unit.km': 'كلم', 'unit.days': 'أيام',

    'tab.out': 'خارج', 'tab.bookings': 'الحجوزات', 'tab.history': 'الأرشيف',
    'rent.search': 'الاسم، الهاتف، السيارة ولا رقم العقد', 'rent.noneOut': 'حتى سيارة ماراهي خارج.', 'rent.noneHistory': 'والو هنا.',
    'rent.notFound': 'العقد ما كاينش', 'rent.contractN': 'عقد {n}',
    'filter.all': 'الكل', 'filter.owed': 'باقي الدراهم', 'filter.returned': 'رجعت', 'filter.cancelled': 'ملغى',

    'book.new': 'حجز جديد', 'book.edit': 'تعديل الحجز', 'book.anyCar': 'أي سيارة', 'book.time': 'ساعة الاستلام',
    'book.missed': '{n} حجز فات وقتو بلا عقد. افتح الحجوزات باش تسكّرهم.', 'book.missedOne': 'فات الوقت',
    'book.none': 'ما كاين حتى حجز مفتوح.', 'book.showAll': 'وريني الحجوزات القديمة', 'book.onlyOpen': 'غير المفتوحة',
    'book.carOut': 'هاذ السيارة خارج حتى {date}.', 'book.otherBooking': '{who} حاجز هاذ السيارة في هاذ الأيام.',

    'form.newTitle': 'عقد جديد', 'form.editTitle': 'تعديل العقد {n}', 'form.checkout': 'خروج السيارة', 'form.fromBooking': 'من حجز',
    'form.car': 'السيارة', 'form.customer': 'الزبون', 'form.dates': 'الأيام', 'form.daysN': '{n} أيام', 'form.from': 'نهار الخروج', 'form.to': 'نهار الرجوع',
    'form.pickupTime': 'ساعة الخروج', 'form.pickupAuto': 'تتسجّل ساعة الحفظ، إلا إذا بدّلتها', 'form.rate': 'سعر اليوم (دج)', 'form.rateDefault': 'السعر العادي',
    'form.carOut': 'السيارة عند الخروج', 'form.kmOut': 'الكيلومترات عند الخروج', 'form.allowed': 'المسموح', 'form.perDay': '{n} كلم في اليوم', 'form.fuelOut': 'البنزين عند الخروج · اضغط على الخانات',
    'form.body': 'الهيكل · الأضرار الموجودة', 'form.payment': 'الدفع', 'form.totalLine': '{n} أيام × {rate}', 'form.notes': 'ملاحظات',
    'form.create': 'أنشئ العقد واطبعو', 'form.needName': 'زيد اسم الزبون',
    'form.busyUntil': 'خارج حتى {date}', 'form.clash': '{car} خارج مع {who} حتى {date}. اختار أيام أخرى ولا سيارة أخرى.',
    'form.bookingClash': '{who} عندو حجز لهاذ السيارة نهار {date}.',
    'cal.rented': 'خارج', 'cal.booked': 'محجوز',
    'pay.now': 'خلّص دركا', 'pay.part': 'خلّص جزء', 'pay.later': 'يخلّص من بعد', 'pay.amount': 'المبلغ المدفوع (دج)', 'pay.title': 'إضافة دفعة', 'pay.owedNow': 'باقي: {v}',

    'fuel.unset': 'ما تسجّلش',
    'dmg.none': 'ما كاين حتى ضرر.', 'dmg.tap': 'اضغط على جزء في الرسم باش تسجّل ضرر.', 'dmg.what': 'واش هو الضرر؟',
    'dmg.placeholder': 'خدش، طبعة، شقّ…', 'dmg.atOut': 'عند الخروج', 'dmg.new': 'جديد عند الرجوع',

    'ret.title': 'إرجاع السيارة', 'ret.editTitle': 'تعديل الإرجاع', 'ret.confirm': 'تأكيد الإرجاع', 'ret.when': 'رجعت نهار', 'ret.kmIn': 'الكيلومترات دركا',
    'ret.kmOutWas': 'خرجت بـ {km} كلم', 'ret.kmLow': 'الكيلومترات أقل من الخروج.', 'ret.fuelIn': 'البنزين دركا (خرجت بـ {out}/8)',
    'ret.newDamage': 'ضرر جديد', 'ret.base': '{n} أيام × {rate}', 'ret.noKm': 'دخّل الكيلومترات باش نحسبو',
    'ret.kmLine': 'مشات {driven} كلم، المسموح {allowed}', 'ret.extraKm': 'كيلومترات زايدة', 'ret.lateLine': '{h} سا {m} د تأخير (مسموح حتى {grace} سا)',
    'ret.onTime': 'في الوقت', 'ret.lateDays': '+{n} يوم', 'ret.lateFee': 'أيام التأخير', 'ret.fuelLine': 'ناقصة {n} خانة × {price}',
    'ret.fuelOk': 'البنزين كيما خرجت', 'ret.fuelFee': 'البنزين', 'ret.otherFee': 'مصاريف أخرى', 'ret.otherNote': 'على واش؟',
    'ret.discount': 'تخفيض', 'ret.payNow': 'خلّص دركا (دج)', 'ret.stillOwed': 'يبقى {v}',

    'tl.out': 'خرجت', 'tl.due': 'لازم ترجع', 'tl.back': 'رجعت', 'tl.noKm': 'الكيلومترات ما تسجّلوش', 'tl.fuel': 'البنزين', 'tl.daysN': '{n} أيام · {km} كلم مسموحة',
    'tl.driven': 'مشات {n} كلم', 'tl.lateBy': '{h} سا تأخير',

    'ext.title': 'تمديد الكراء', 'ext.newEnd': 'نهار الرجوع الجديد', 'ext.newTotal': '{n} أيام، المجموع الجديد {v}',
    'undo.title': 'إلغاء الإرجاع؟', 'undo.text': 'العقد يرجع "خارج" والسيارة "مكرية". واش سجّلت عند الإرجاع (الكيلومترات، البنزين، الحساب) يبقى محفوظ.',
    'cancel.title': 'إلغاء هاذ العقد؟', 'cancel.text': 'السيارة تولّي حرّة والعقد ما يتحسبش في الإحصائيات. تقدر تسترجعو من بعد.',
    'delete.title': 'حذف نهائي؟', 'delete.text': 'العقد وتاريخو يتنحاو نهائيا. ما تقدرش ترجعهم.',

    'hist.title': 'التاريخ', 'hist.created': 'تدار العقد', 'hist.paidN': 'خلّص {v}', 'hist.returned': 'رجعت', 'hist.returnEdited': 'تبدّلت معلومات الإرجاع',
    'hist.returnUndone': 'تلغى الإرجاع', 'hist.cancelled': 'تلغى', 'hist.restored': 'تسترجع', 'hist.extended': 'تمدّد حتى {date}',
    'hist.payment': 'دفعة {v}', 'hist.edited': 'تعدّل',
    'fld.end_date': 'نهار الرجوع', 'fld.start_date': 'نهار الخروج', 'fld.daily_rate': 'السعر', 'fld.car_id': 'السيارة', 'fld.mileage_out': 'الكيلومترات',
    'fld.paid_amount': 'الدفع', 'fld.pickup_time': 'الساعة', 'fld.fuel_out': 'البنزين', 'fld.total_cost': 'المجموع', 'fld.notes': 'الملاحظات', 'fld.damages_out': 'الأضرار',

    'toast.saved': 'تحفظ', 'toast.created': 'تدار العقد {n}', 'toast.returned': 'السيارة رجعت', 'toast.undone': 'تلغى الإرجاع',
    'toast.cancelled': 'تلغى العقد', 'toast.restored': 'تسترجع العقد', 'toast.extended': 'تمدّد الكراء', 'toast.paid': 'تزادت الدفعة',
    'toast.error': 'ما مشاتش. تأكد من الأنترنت وعاود.', 'toast.uploadError': 'التحميل ما مشاش. جرّب صورة أصغر.',

    'cars.empty': 'ما كاين حتى سيارة.', 'car.add': 'زيد سيارة', 'car.unknown': 'سيارة محذوفة', 'car.notFound': 'السيارة ما كايناش',
    'car.thisMonth': 'هاذ الشهر {v} · {d} أيام · {p}% مكرية', 'car.showGone': 'وريني السيارات اللي خرجت من الأسطول', 'car.hideGone': 'خبّي السيارات اللي خرجت من الأسطول',
    'car.info': 'السيارة', 'car.make': 'الماركة', 'car.model': 'الموديل', 'car.year': 'العام', 'car.color': 'اللون', 'car.plate': 'رقم التسجيل', 'car.mileage': 'الكيلومترات',
    'car.gearbox': 'العلبة', 'car.auto': 'أوتوماتيك', 'car.manual': 'عادية', 'car.fuel': 'الوقود', 'car.vin': 'رقم الهيكل',
    'car.bought': 'شريتها بـ (دج)', 'car.boughtHint': 'غير انت تشوفها', 'car.papers': 'الوثائق والصيانة', 'car.insurance': 'التأمين حتى',
    'car.inspection': 'المراقبة التقنية حتى', 'car.nextOil': 'الفيدونج الجاي في (كلم)', 'car.body': 'أضرار الهيكل', 'car.photos': 'الصور',
    'car.history': 'الكراءات', 'car.retire': 'نحّيها من الأسطول', 'car.retireText': 'السيارة تختفي من القوائم ولوحة المفاتيح. الكراءات والإحصائيات تاعها يبقاو.',
    'car.bringBack': 'رجّعها للأسطول', 'car.deleteText': 'هاذ السيارة ما عندها حتى كراء. تتحذف نهائيا.',
    'car.daysBusy': '{d} أيام مكرية · {p}%', 'car.avgMonth': 'المعدل في الشهر', 'car.avgProfit': 'ربح {v} في الشهر',
    'car.sinceStart': 'الربح من {date}', 'car.earnedSpent': 'دخل {e} · مصاريف {s}',
    'fuelType.Petrol': 'بنزين', 'fuelType.Diesel': 'مازوت', 'fuelType.Hybrid': 'هجين', 'fuelType.LPG': 'سيرغاز',
    'alert.insurance': 'التأمين يكمل في {n} أيام', 'alert.insuranceExpired': 'التأمين كمل {date}',
    'alert.inspection': 'المراقبة التقنية في {n} أيام', 'alert.inspectionExpired': 'المراقبة التقنية فاتت {date}',
    'alert.oilSoon': 'الفيدونج بعد {km} كلم', 'alert.oilOver': 'الفيدونج فات بـ {km} كلم',

    'exp.title': 'المصاريف', 'exp.add': 'زيد مصروف', 'exp.edit': 'تعديل المصروف', 'exp.none': 'ما كاين حتى مصروف. زيد الفيدونج، التصليح، التأمين… باش تشوف الربح الحقيقي.',
    'exp.amount': 'المبلغ (دج)', 'exp.date': 'التاريخ', 'exp.km': 'الكيلومترات', 'exp.note': 'ملاحظة', 'exp.deleteTitle': 'حذف هاذ المصروف؟',
    'exp.oil': 'فيدونج', 'exp.repair': 'تصليح', 'exp.tyres': 'عجلات', 'exp.insurance': 'تأمين', 'exp.inspection': 'مراقبة تقنية',
    'exp.wash': 'غسيل', 'exp.parts': 'قطع غيار', 'exp.other': 'أخرى',
    'upload.add': 'زيد صور', 'upload.busy': 'راهو يتحمّل…',

    'cust.add': 'زيد زبون', 'cust.count': '{n} زبون', 'cust.searchHint': 'ابحث بالاسم، الهاتف ولا البطاقة',
    'cust.new': 'زبون جديد', 'cust.newOne': 'زبون جديد', 'cust.existing': 'زبون معروف', 'cust.rentalsN': '{n} كراء',
    'cust.name': 'الاسم واللقب', 'cust.phone': 'الهاتف', 'cust.idNo': 'رقم البطاقة / الرخصة', 'cust.address': 'العنوان',
    'cust.unknown': 'بلا اسم', 'cust.noPhone': 'بلا هاتف', 'cust.blacklisted': 'في القائمة السوداء', 'cust.blacklistLabel': 'القائمة السوداء: نبّهني قبل ما نكري لهاذ الزبون',
    'cust.blacklistWarn': 'هاذ الزبون في القائمة السوداء تاعك.', 'cust.none': 'ما لقيناش زبون.', 'cust.notFound': 'الزبون ما كاينش',
    'cust.sort.recent': 'الجدد', 'cust.sort.best': 'أحسن الزبائن', 'cust.sort.owed': 'عليهم دراهم',
    'cust.dupTitle': '{n} زبائن مكرّرين', 'cust.maybeDup': 'نفس الشخص مع {names}؟', 'cust.merged': 'تدمجو الزبائن',
    'cust.rentals': 'الكراءات', 'cust.spent': 'خلّص', 'cust.history': 'الكراءات', 'cust.noRentals': 'ما كاين حتى كراء.', 'cust.hasBooking': 'عندو حجز مفتوح',
    'cust.idPhoto': 'صورة البطاقة / الرخصة', 'cust.seeId': 'شوف البطاقة', 'cust.uploadId': 'حمّل صورة البطاقة', 'cust.replaceId': 'بدّل', 'cust.idUploaded': 'الصورة تزادت. احفظ باش تبقى.',
    'cust.deleteText': 'هاذ الزبون ما عندو حتى كراء. يتحذف نهائيا.',
    'merge.title': 'دمج الزبائن', 'merge.text': 'اختار الزبون اللي يبقى. الكراءات والحجوزات تاع {name} يروحو ليه، ومن بعد {name} يتحذف.',
    'merge.confirm': 'نقل {n} كراء من {from} لـ {to}، ومن بعد حذف {from}؟',

    'stats.byMonth': 'بالشهر', 'stats.perCarAll': 'كل سيارة من البداية', 'stats.earnedIn': 'المدخول في {m}', 'stats.soFar': 'لحد الآن', 'stats.vsPrev': 'على الشهر اللي فات',
    'stats.profit': 'الربح', 'stats.noCosts': 'بلا مصاريف', 'stats.daysRented': 'يوم مكري', 'stats.fleetBusy': 'الأسطول مكري',
    'stats.perDay': '{v} لليوم المكري', 'stats.spent': 'المصاريف {v}', 'stats.chart': 'المدخول، 6 أشهر', 'stats.earned': 'المدخول', 'stats.spentLegend': 'المصاريف',
    'stats.byCar': 'بالسيارة', 'stats.sort.earned': 'المدخول', 'stats.sort.profit': 'الربح', 'stats.sort.days': 'الأيام',
    'stats.carLine': '{d} من {a} يوم مكرية ({p}%)', 'stats.perDayShort': '{v} لليوم', 'stats.spentShort': 'مصاريف {v}', 'stats.profitShort': 'ربح {v}',
    'stats.lifetimeHint': 'المعدّلات من نهار دخلت كل سيارة. الكراء الطويل يتقسّم على الأشهر اللي دام فيها.',
    'stats.monthsN': '{n} أشهر', 'stats.avgEarned': 'المدخول / شهر', 'stats.avgProfit': 'الربح / شهر', 'stats.totalEarned': 'المدخول الكل',
    'stats.totalSpent': 'المصاريف الكل', 'stats.daysTotal': '{n} يوم مكري في المجموع',

    'set.language': 'اللغة', 'set.rules': 'شروط الكراء', 'set.dailyRate': 'سعر اليوم العادي (دج)', 'set.dailyRateHint': 'يتعمّر وحدو في كل عقد جديد',
    'set.kmPerDay': 'الكيلومترات المسموحة في اليوم', 'set.extraKm': 'سعر الكيلومتر الزايد (دج)', 'set.fuelBar': 'سعر خانة البنزين (دج)',
    'set.fuelBarHint': 'الخزان معمّر = 8 خانات = {v}', 'set.grace': 'التأخير المسموح (ساعات)', 'set.graceHint': 'كثر من هاكا يتحسب يوم كامل',
    'set.contractNote': 'هاذ الشروط تتطبع في كل عقد.',


    'form.daysN_one': 'يوم واحد', 'late.days_one': 'يوم تأخير', 'ret.base_one': 'يوم واحد × {rate}', 'form.totalLine_one': 'يوم واحد × {rate}',
    'ext.newTotal_one': 'يوم واحد، المجموع الجديد {v}', 'tl.daysN_one': 'يوم واحد · {km} كلم مسموحة', 'cust.rentalsN_one': 'كراء واحد', 'stats.monthsN_one': 'شهر واحد',
    'stats.daysTotal_one': 'يوم واحد مكري في المجموع', 'ret.lateDays_one': '+يوم', 'car.daysBusy_one': 'يوم واحد مكري · {p}%',
    'print.both': 'النسختين', 'print.customer': 'نسخة الزبون', 'print.agency': 'نسخة الوكالة', 'print.created': 'العقد تحفظ. اطبعو باش يمضي الزبون.',
};

const DICTS = { en, ar };
const I18nContext = createContext(null);

const initialLang = () => {
    try { return localStorage.getItem('rent.lang') || 'en'; } catch { return 'en'; }
};

export const I18nProvider = ({ children }) => {
    const [lang, setLangState] = useState(initialLang);

    useEffect(() => {
        document.documentElement.lang = lang;
        document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    }, [lang]);

    const setLang = useCallback((l) => {
        setLangState(l);
        try { localStorage.setItem('rent.lang', l); } catch { /* private mode */ }
    }, []);

    const t = useCallback((key, vars) => {
        const one = vars && (Number(vars.n) === 1 || Number(vars.d) === 1) ? `${key}_one` : null;
        let s = (one && (DICTS[lang][one] ?? en[one])) ?? DICTS[lang][key] ?? en[key] ?? key;
        if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v ?? ''));
        return s;
    }, [lang]);

    const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);
    return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
};

export const useI18n = () => useContext(I18nContext);
export const DICTIONARIES = DICTS;
