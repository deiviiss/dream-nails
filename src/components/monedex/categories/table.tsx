import { DeleteCategory, ToggleCategoryStatus, UpdateCategory } from '@/components/monedex/categories/buttons'
import { Badge } from '@/components/ui/badge'
import { Spinner } from '@/components/ui/spinner'
import { fetchFilteredCategories } from '@/lib/data'

import type { JSX } from "react";

export default async function CategoriesTable({
  query,
  currentPage
}: {
  query: string
  currentPage: number
}): Promise<JSX.Element> {
  const categories = await fetchFilteredCategories(query, currentPage)

  if (categories.length === 0) {
    return (
      <Spinner name='categorías' color='text-monedex-light' />
    )
  }

  return (
    <div className='w-full'>
      <div className='mt-3 flow-root'>
        <div className='overflow-x-auto'>
          <div className='inline-block min-w-full align-middle'>
            <div className='overflow-hidden rounded-md bg-gray-50 p-2 md:pt-0'>
              <div className='md:hidden'>
                {categories?.map((category) => (
                  <div
                    key={category.id}
                    className='mb-2 w-full rounded-md bg-white p-4'
                  >
                    {/* title card */}
                    <div className='flex items-center justify-between border-b pb-4'>
                      <div>
                        <h1>{category.name}</h1>
                        <Badge
                          variant={category.is_active ? 'default' : 'secondary'}
                          className={
                            category.is_active
                              ? 'mt-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100'
                              : 'mt-1 bg-gray-200 text-gray-600 hover:bg-gray-200'
                          }
                        >
                          {category.is_active ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </div>

                      {/*  buttons toggle - update - delete */}
                      <div className='flex justify-end gap-2'>
                        <ToggleCategoryStatus id={category.id} isActive={category.is_active} />
                        <UpdateCategory id={category.id} />
                        <DeleteCategory id={category.id} />
                      </div>
                    </div>
                    {/* body card */}
                    <div className='flex w-full items-center justify-between border-b py-5'>
                      <div className='flex flex-col w-full'>
                        <p className='text-xs'>Descripción</p>
                        <p className='font-medium'>
                          {category.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <table className='hidden min-w-full rounded-md text-gray-900 md:table'>
                <thead className='rounded-md bg-gray-50 text-left text-sm font-normal'>
                  <tr>
                    <th scope='col' className='px-4 py-5 font-medium sm:pl-6'>
                      Categoria
                    </th>
                    <th scope='col' className='px-3 py-5 font-medium'>
                      Descripción
                    </th>
                    <th scope='col' className='px-3 py-5 font-medium'>
                      Estado
                    </th>
                    <th scope='col' className='relative py-3 pl-6 pr-3'>
                      <span className='sr-only'>Acciones</span>
                    </th>
                  </tr>
                </thead>

                <tbody className='divide-y divide-gray-200 text-gray-900'>
                  {categories.map((category) => (
                    <tr key={category.id} className='group'>
                      <td className='whitespace-nowrap bg-white py-5 pl-4 pr-3 text-sm text-black group-first-of-type:rounded-md group-last-of-type:rounded-md sm:pl-6'>
                        <div className='flex items-center gap-3'>
                          <p>{category.name}</p>
                        </div>
                      </td>
                      <td className='whitespace-nowrap bg-white px-4 py-5 text-sm'>
                        {category.description}
                      </td>
                      <td className='whitespace-nowrap bg-white px-3 py-5 text-sm'>
                        <Badge
                          variant={category.is_active ? 'default' : 'secondary'}
                          className={
                            category.is_active
                              ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-100'
                              : 'bg-gray-200 text-gray-600 hover:bg-gray-200'
                          }
                        >
                          {category.is_active ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>
                      <td className='whitespace-nowrap bg-white py-3 pl-6 pr-3'>
                        <div className='flex justify-end gap-2'>
                          <ToggleCategoryStatus id={category.id} isActive={category.is_active} />
                          <UpdateCategory id={category.id} />
                          <DeleteCategory id={category.id} />
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
