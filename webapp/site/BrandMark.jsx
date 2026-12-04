import normal from './assets/mark-48.webp';
import retina from './assets/mark-96.webp';
import dense from './assets/mark-144.webp';

export default function BrandMark({alt=''}) {
  return <img className="pk-mark" src={normal} srcSet={normal+' 1x, '+retina+' 2x, '+dense+' 3x'}
    alt={alt} width="48" height="24" decoding="async"/>;
}
