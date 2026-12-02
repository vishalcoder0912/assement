import {test,expect} from '@playwright/test';
test('browser signup, upload, presets, analysis, chart, scenario, save, restore and logout',async({page})=>{
 await page.goto('/');
 await page.getByRole('button',{name:'Create account'}).click();
 await page.getByLabel('Email').fill('browser-'+Date.now()+'@example.com');
 await page.getByLabel('Password').fill('browser-test-password-123');
 await page.getByRole('button',{name:'Register',exact:true}).click();
 await expect(page.getByRole('heading',{name:'Strategy workspace'})).toBeVisible();
 await page.getByRole('button',{name:'Load sample'}).click();
 await page.getByRole('button',{name:'Upload snapshot'}).click();
 await expect(page.getByText('Snapshot uploaded. Build your strategy below.')).toBeVisible();
 for(const [preset,count] of [['Long straddle',2],['Iron condor',4],['Bull call spread',2]] as const){
  await page.getByRole('button',{name:preset,exact:true}).click();
  await expect(page.locator('.leg')).toHaveCount(count);
  await page.getByRole('button',{name:'Analyze strategy'}).click();
  await expect(page.getByRole('heading',{name:'04 / '+preset})).toBeVisible();
  await expect(page.locator('.recharts-line-curve').first()).toBeVisible();
  await expect(page.getByRole('heading',{name:'Net Greeks (position units)'})).toBeVisible();
 }
 await expect(page.getByText('₹2,625.00',{exact:true})).toBeVisible();
 await expect(page.getByText('₹4,875.00',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Explain this strategy'}).click();
 await expect(page.getByText('Explanation provider: mock',{exact:true})).toBeVisible();
 const slider=page.getByRole('slider').nth(1);
 await slider.focus();await slider.press('ArrowRight');
 await expect(page.getByText('Scenario P&L',{exact:true})).toBeVisible();
 await page.getByRole('button',{name:'Reset scenario'}).click();
 await page.getByRole('button',{name:'Save strategy'}).click();
 await expect(page.getByText('Strategy saved.')).toBeVisible();
 await page.reload();
 await expect(page.getByRole('heading',{name:'Strategy workspace'})).toBeVisible();
 await page.getByLabel('Saved strategies').selectOption({label:'Bull call spread'});
 await expect(page.locator('.leg')).toHaveCount(2);
 await page.setViewportSize({width:390,height:844});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(391);
 await page.getByRole('button',{name:'Sign out'}).click();
 await expect(page.getByRole('heading',{name:'Welcome back'})).toBeVisible();
});
