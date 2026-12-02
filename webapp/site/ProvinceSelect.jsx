import {provinces} from '../../supabase/functions/saraf-website/provinces.mjs';
export default function ProvinceSelect({all=false,...props}){
 return <select {...props}><option value="">{all?'همهٔ ولایت‌ها':'انتخاب ولایت'}</option>{provinces.map(name=><option key={name} value={name}>{name}</option>)}</select>
}
