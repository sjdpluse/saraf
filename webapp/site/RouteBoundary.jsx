import {Component} from 'react';

export default class RouteBoundary extends Component {
  state = {failed:false};
  static getDerivedStateFromError() { return {failed:true}; }
  componentDidUpdate(previous) {
    if(this.state.failed && previous.page!==this.props.page) this.setState({failed:false});
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <main className="sw-wrap pk-loading" role="alert">
      <p>این بخش بارگذاری نشد.</p>
      <button className="sw-text-button" onClick={()=>window.location.reload()}>بارگذاری دوباره</button>
    </main>;
  }
}
