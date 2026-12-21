export function promptCardMatches(card, filters) {
  return (filters.media==='all'||card.media===filters.media)
    &&(filters.model==='all'||card.model===filters.model)
    &&(filters.scenario==='all'||card.scenario===filters.scenario)
    &&(filters.collection==='all'||card.resultType===filters.collection);
}
