import {branches} from '../../supabase/functions/saraf-website/categoryTree.mjs';
export default function BranchSelect({root,value,onChange,all=false}){
 const groups=branches[root]||[];
 if(!groups.length)return null;
 return <label className="sw-field">زیردسته<select name="sub" value={value||''} onChange={e=>onChange(e.target.value)}><option value="">{all?'همهٔ زیردسته‌ها':'انتخاب کنید (اختیاری)'}</option>{groups.map(([key,label,parts])=>parts.length?<optgroup key={key} label={label}><option value={key}>{label} · همه</option>{parts.map(([id,name])=><option key={id} value={id}>{label} › {name}</option>)}</optgroup>:<option key={key} value={key}>{label}</option>)}</select></label>;
}
