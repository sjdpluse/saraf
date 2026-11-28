const months = ['حمل','ثور','جوزا','سرطان','اسد','سنبله','میزان','عقرب','قوس','جدی','دلو','حوت'];
const formatter = new Intl.DateTimeFormat('en-u-ca-persian-nu-latn', {
  timeZone:'Asia/Kabul', year:'numeric', month:'numeric', day:'numeric',
  hour:'2-digit', minute:'2-digit', hourCycle:'h23',
});
export function formatAfghanDate(value) {
  if(value == null || value === '') return '';
  const date = new Date(value);
  if(!Number.isFinite(date.getTime())) return '';
  const parts = Object.fromEntries(formatter.formatToParts(date).map(({type,value})=>[type,value]));
  return `${parts.day} ${months[Number(parts.month)-1]} ${parts.year}، ${parts.hour}:${parts.minute}`
    .replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[Number(d)]);
}
