import {branches} from '../../supabase/functions/saraf-website/categoryTree.mjs';

export default function CategoryBranches({root,selected,link}){
  const groups=branches[root]||[];
  if(!groups.length)return null;
  return <ul className="pk-category-branches" aria-label="زیردسته‌ها">
    {groups.map(([key,label,children])=>{
      const expanded=selected===key||children.some(([id])=>id===selected);
      return <li key={key}>{link(key,label)}
        {expanded&&children.length>0&&<ul>{children.map(([id,name])=><li key={id}>{link(id,name)}</li>)}</ul>}
      </li>;
    })}
  </ul>;
}
