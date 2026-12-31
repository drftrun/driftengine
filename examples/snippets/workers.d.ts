/** What Vite makes of a worker's own entry where it is to go inside the script that starts it. */
declare module '*?worker&inline' {
  const Made: new () => Worker;
  export default Made;
}
