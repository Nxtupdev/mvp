import DemoBackPill from '@/components/DemoBackPill'

export default async function Layout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ shop_id: string }>
}) {
  const { shop_id } = await params
  return (
    <>
      {children}
      <DemoBackPill shopId={shop_id} />
    </>
  )
}
