"use client"
import {Component, type ComponentType} from "react"
import type {L} from "./language"

// One in-flight request per feature. Drop rejected promises so a manual retry
// makes a new import attempt. No timer, speculative prefetch or page reload.
export function onDemand<P extends {l:L}>(load:()=>Promise<ComponentType<P>>):ComponentType<P> {
  let cached:ComponentType<P>|undefined
  let pending:Promise<ComponentType<P>>|undefined
  return class Deferred extends Component<P,{failed:boolean; ready:boolean}> {
    state={failed:false,ready:!!cached}
    private ticket=0
    componentDidMount(){ if(!this.state.ready) this.start() }
    componentWillUnmount(){ this.ticket++ }
    start=()=>{
      const ticket=++this.ticket
      if(this.state.failed) this.setState({failed:false})
      pending??=load().then(view=>{
        cached=view
        return view
      },error=>{
        pending=undefined
        throw error
      })
      pending.then(()=>{
        if(ticket===this.ticket)this.setState({ready:true})
      },()=>{
        if(ticket===this.ticket)this.setState({failed:true})
      })
    }
    render(){
      const View=cached
      if(this.state.ready&&View)return <View {...this.props}/>
      const {l}=this.props
      return this.state.failed?
        <section role="alert">{l("功能未加载，请检查网络。","読み込めません。接続を確認してください。")}
          <button className="add" type="button" onClick={this.start}>{l("重新加载","再読み込み")}</button>
        </section>:
        <section role="status" aria-busy="true">{l("正在加载…","読み込み中…")}</section>
    }
  }
}
