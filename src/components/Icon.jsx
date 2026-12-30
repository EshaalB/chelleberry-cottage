// Phosphor duotone icons (MIT), kept in assets/ui/icons. They take the colour of the words beside them.
const ALL = import.meta.glob('../assets/ui/icons/*.svg', { eager: true, query: '?raw', import: 'default' })
export const Icon = ({ name }) => <span className="ic" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ALL[`../assets/ui/icons/${name}.svg`] }} />
